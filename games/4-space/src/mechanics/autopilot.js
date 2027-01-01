// Plays the game the way a person would: it looks at the world, then presses real keys and drags the mouse.
import { BEACON, ISLANDS, LAMPS, TRAIL, groundAt, isleById } from './layout.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DEG = Math.PI / 180;
// Keys for each 45 degree heading, counted anticlockwise from "forward".
const KEYS = [['KeyW'], ['KeyW', 'KeyA'], ['KeyA'], ['KeyA', 'KeyS'], ['KeyS'], ['KeyS', 'KeyD'], ['KeyD'], ['KeyD', 'KeyW']];

const trail = Object.fromEntries(TRAIL.map((t) => [t.isle, t.pts]));
const run = (p, view = 0) => ({ do: 'run', x: p.x, z: p.z, view });
const leap = (x, z, view = 0, glide = true) => ({ do: 'leap', x, z, view, glide });
const land = (pts, view) => leap(pts[0].x + (pts[1].x - pts[0].x) * 0.4, pts[0].z + (pts[1].z - pts[0].z) * 0.4, view);
const top = (id, view, glide) => leap(isleById[id].x, isleById[id].z, view, glide);
const light = (i, view = 0) => ({ do: 'light', x: LAMPS[i].x, z: LAMPS[i].z, view });

export function route() {
  const { home, garden, ruins, hill, orchard, light: end } = trail;
  return [
    { do: 'wait', s: 0.9 },
    run(home[1]), light(0), top('s1', 0), land(garden, 0),
    run(garden[1], 25), light(1, 20), run(garden[2]), land(ruins, -40),
    run(ruins[1]), light(2, -20), run(ruins[2]), top('s2', 0), top('s3', 0), land(hill, 0),
    run(hill[1], 20), light(3, 20), run(hill[2]), land(orchard, 42),
    run(orchard[1]), light(4, 0), run(orchard[2], 0), top('s4', -30), top('s5', 0), land(end, 0),
    run(end[1]), { do: 'beacon', x: BEACON.door.x, z: BEACON.door.z, view: 0 },
  ];
}

export class Autopilot {
  /** hands: { down(code), up(code), look(dx) } — whoever turns those into real input events. */
  constructor(game, hands, radiansPerPixel) {
    this.game = game; this.hands = hands; this.sens = radiansPerPixel;
    this.plan = route(); this.i = 0; this.t = 0; this.held = new Set(); this.carry = 0; this.turn = 0; this.air = false; this.repeat = 0;
  }
  get done() { return this.i >= this.plan.length; }
  next() { this.i++; this.t = 0; this.air = false; }
  hold(codes) {
    for (const c of this.held) if (!codes.includes(c)) { this.hands.up(c); this.held.delete(c); }
    for (const c of codes) if (!this.held.has(c) || this.repeat) { this.hands.down(c); this.held.add(c); }
  }
  tap(code) { this.hands.down(code); this.hands.up(code); }

  step(dt, yaw) {
    if (this.done) { this.hold([]); return; }
    const g = this.game, p = g.player, a = this.plan[this.i];
    this.t += dt; this.repeat = Math.floor(this.t * 4) !== Math.floor((this.t - dt) * 4); // keys auto-repeat, so a blur can't strand them
    if (g.phase !== 'playing' || g.mode === 'fading' || g.mode === 'waking') { this.hold([]); return; }
    if (g.falls !== this.falls) { this.falls = g.falls; if (g.falls) this.recover(); }
    if (a.do === 'wait') { this.hold([]); if (this.t > a.s) this.next(); return; }
    if (g.mode !== 'free') { this.hold([]); if (a.do === 'light' && g.mode === 'lighting') this.lighting = true; this.look(dt, yaw, this.heading(a), a.view); return; }
    if (this.lighting) { this.lighting = false; this.next(); return; }

    const dist = Math.hypot(a.x - p.x, a.z - p.z);
    let want = this.heading(a);
    const keys = [];
    if (a.do === 'run' && dist < 1.3) { this.next(); return; }
    if ((a.do === 'light' && dist < 1.9) || (a.do === 'beacon' && dist < 1.5)) {
      this.hold([]);
      if (p.speed < 0.8) this.tap('KeyE');
      return;
    }
    if (a.do === 'leap') {
      if (p.grounded && this.air) { this.next(); return; }
      if (p.grounded) {
        const ux = -Math.sin(want), uz = -Math.cos(want);
        if (!groundAt(p.x + ux * 0.75, p.z + uz * 0.75)) { keys.push('Space'); }
      } else { this.air = true; if ((a.glide || p.vy > 0) && dist > 1.4) keys.push('Space'); }
    }
    for (const s of g.shadows) { // steer round anything dark that is close and ahead
      if (!s.alive || !p.grounded) continue;
      const sx = s.px - p.x, sz = s.pz - p.z, d = Math.hypot(sx, sz), ahead = wrap(Math.atan2(-sx, -sz) - want);
      if (d < 4.4 && Math.abs(ahead) < 1.5) want -= Math.sign(ahead || 1) * (1 - d / 4.4) * 2.0;
    }
    this.look(dt, yaw, this.heading(a), a.view);
    const rel = wrap(want - yaw), oct = ((Math.round(rel / (45 * DEG)) % 8) + 8) % 8;
    if (dist > 0.4) keys.push(...KEYS[oct]);
    this.hold(keys);
  }
  heading(a) { const p = this.game.player; return Math.atan2(-(a.x - p.x), -(a.z - p.z)); }
  /** Drag the view towards the heading, plus a side angle on some legs. Whole pixels, like a mouse. */
  look(dt, yaw, want, view) {
    // Aim off by exactly 45 degrees and one diagonal key pair still runs true.
    const side = Math.abs(view) > 22 ? Math.sign(view) * 45 : 0;
    const err = wrap(want - side * DEG - yaw), rate = Math.max(-2.6, Math.min(2.6, err * 5));
    this.turn += (rate - this.turn) * (1 - Math.exp(-9 * dt));
    this.carry += (-this.turn * dt) / this.sens;
    const px = Math.trunc(this.carry);
    if (px) { this.carry -= px; this.hands.look(px); }
  }
  recover() { // sent back to a lamp: pick the plan up just after it
    const lit = this.game.lit;
    this.i = lit ? this.plan.findIndex((a, i) => a.do === 'light' && this.plan.slice(0, i + 1).filter((b) => b.do === 'light').length === lit) + 1 : 1;
    this.t = 0; this.air = false;
  }
}
export const DEMO_ISLES = ISLANDS.length;
