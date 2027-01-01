// The mechanic with no renderer: the real router, the real autopilot, synthetic events.
import test from 'node:test';
import assert from 'node:assert/strict';
class FakeWindow extends EventTarget {}
globalThis.window = new FakeWindow();
globalThis.document = { pointerLockElement: null };
try { globalThis.navigator ??= {}; } catch { /* Node 21+ defines it */ }
const ev = (type, props) => Object.assign(new Event(type, { cancelable: true }), props);
const target = new EventTarget();
const { LamplighterGame, STEP } = await import('../src/mechanics/game.js');
const { Autopilot } = await import('../src/mechanics/autopilot.js');
const { createControls, SENSITIVITY } = await import('../src/mechanics/controls.js');
const layout = await import('../src/mechanics/layout.js');
const hands = {
  down: (code) => window.dispatchEvent(ev('keydown', { code })), up: (code) => window.dispatchEvent(ev('keyup', { code })),
  look(dx) { for (const [t, b] of [['pointerdown', 2], ['pointermove', 2], ['pointerup', 0]]) target.dispatchEvent(ev(t, { button: 2, buttons: b, movementX: dx, movementY: 0 })); },
};
const controls = createControls(target);
controls.router.gamepadIndex = null;
const idle = { moveX: 0, moveY: 0, yaw: 0, jump: false, hold: false, interact: false };

function playDemo(log) {
  controls.router.reset(); controls.router.setLook(layout.SPAWN.yaw, 0); controls.frame();
  const g = new LamplighterGame(); g.command('start');
  const bot = new Autopilot(g, hands, SENSITIVITY), marks = [], trace = [];
  g.on('*', (e) => { if (['lamp_lit', 'caught', 'fell', 'beacon_lit', 'won', 'respawn'].includes(e.type)) marks.push(`${g.time.toFixed(2)} ${e.type} ${e.index ?? ''}`); });
  let n = 0; const near = {};
  while (g.phase !== 'won' && g.time < 150) {
    bot.step(STEP, controls.router.yaw); g.step(controls.frame());
    for (const s of g.shadows) if (s.alive && g.mode === 'free') { const d = Math.hypot(s.px - g.player.x, s.pz - g.player.z); near[g.lit] = Math.min(near[g.lit] ?? 99, d); }
    if (n++ % 60 === 0) trace.push(`${g.player.x.toFixed(4)},${g.player.y.toFixed(4)},${g.player.z.toFixed(4)}`);
  }
  if (log) console.log(marks.join('\n'), `\nplan ${bot.i}/${bot.plan.length}`, 'closest shadow by lamps lit', near);
  return { g, marks, trace };
}

test('the demo wins in 45 to 75 seconds without being caught, and plays the same way twice', () => {
  const a = playDemo(true), b = playDemo(false);
  assert.equal(a.g.phase, 'won'); assert.equal(a.g.lit, 5); assert.equal(a.g.falls, 0);
  assert.ok(a.g.time >= 45 && a.g.time <= 75, `took ${a.g.time}`);
  assert.deepEqual(a.trace, b.trace);
});
test('walking off an island sends you to the start, then to the last lamp', () => {
  const g = new LamplighterGame(); g.command('start');
  const drop = () => { g.player.x = 200; g.player.y = 0; g.player.grounded = false; for (let i = 0; i < 400; i++) g.step(idle); };
  drop(); assert.equal(g.falls, 1); assert.ok(Math.abs(g.player.x - layout.SPAWN.x) < 0.1);
  Object.assign(g.player, { x: layout.LAMPS[0].x + 1.5, z: layout.LAMPS[0].z, y: layout.LAMPS[0].y, grounded: true });
  g.step({ ...idle, interact: true }); for (let i = 0; i < 200; i++) g.step(idle);
  assert.equal(g.lit, 1); drop(); assert.equal(g.falls, 2);
  assert.ok(Math.hypot(g.player.x - layout.LAMPS[0].x, g.player.z - layout.LAMPS[0].z) < 3);
});
test('a shadow catches you, and lighting its lamp dissolves it', () => {
  const g = new LamplighterGame(); g.command('start');
  const s = g.shadows[1]; Object.assign(g.player, { x: s.px, y: s.py - 0.3, z: s.pz }); g.step(idle);
  assert.ok(g.events.includes('caught')); assert.equal(g.mode, 'fading');
  g.command('restart'); g.lit = 1; g.lamps[0].lit = true; const l = layout.LAMPS[1];
  Object.assign(g.player, { x: l.x + 1, y: l.y, z: l.z, grounded: true });
  g.step({ ...idle, interact: true }); for (let i = 0; i < 100; i++) g.step(idle);
  assert.equal(g.shadows[0].alive, false); assert.equal(g.shadows[1].alive, true);
});
test('lamps must be lit in order and the lighthouse refuses until five burn', () => {
  const g = new LamplighterGame(); g.command('start');
  const l = layout.LAMPS[2]; Object.assign(g.player, { x: l.x + 1, y: l.y, z: l.z, grounded: true }); g.shadows.forEach((s) => { s.alive = false; });
  g.step({ ...idle, interact: true }); assert.equal(g.lit, 0); assert.ok(g.events.includes('denied'));
  const d = layout.BEACON.door; Object.assign(g.player, { x: d.x, z: d.z, y: layout.groundAt(d.x, d.z).y, grounded: true });
  g.step({ ...idle, interact: true }); assert.equal(g.beacon.lit, false); assert.equal(g.mode, 'free');
});
test('the glide is slower down and further than a jump', () => {
  const fly = (hold) => { const g = new LamplighterGame(); g.command('start'); Object.assign(g.player, { x: 100, y: 10, z: 0, grounded: false, vy: 0, air: 1 }); let n = 0; while (g.player.y > 0 && n < 5000) { g.step({ ...idle, moveY: 1, hold }); n++; } return { s: n * STEP, d: -g.player.z }; };
  const a = fly(false), b = fly(true); assert.ok(b.s > a.s * 3); assert.ok(b.d > a.d * 3);
});
