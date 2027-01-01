// Lamplighter's rules. No renderer, no DOM: input frame in, state and events out, in fixed steps.
import { BEACON, LAMPS, SHADOWS, SOLIDS, SPAWN, groundAt } from './layout.js';

export const STEP = 1 / 120;
export const TUNING = Object.freeze({
  runSpeed: 5.9, groundAccel: 58, airAccel: 24, glideAccel: 15, friction: 46,
  gravity: 25, jumpSpeed: 9.7, coyote: 0.13, buffer: 0.14, stepUp: 0.5, mantle: 1.0,
  glideSpeed: 8.4, glideFall: 1.65, glideCatch: 7, turn: 13,
  reach: 3.1, lightAt: 0.55, lightEnd: 1.35, catchRadius: 1.2,
  fallY: -15.5, fadeOut: 0.42, fadeIn: 0.4, beaconAt: 2.4, wonAt: 5.4,
});
const T = TUNING, TAU = Math.PI * 2;
const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const approach = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

export class LamplighterGame {
  constructor() {
    this.listeners = new Map();
    this.events = [];
    this.phase = 'title';
    this.paused = false;
    this.reset();
  }
  on(type, fn) { (this.listeners.get(type) ?? this.listeners.set(type, new Set()).get(type)).add(fn); return () => this.listeners.get(type).delete(fn); }
  emit(type, data = {}) {
    this.events.push(type); if (this.events.length > 400) this.events.shift();
    for (const fn of this.listeners.get(type) ?? []) fn(data);
    for (const fn of this.listeners.get('*') ?? []) fn({ type, ...data });
  }

  reset() {
    this.time = 0;
    this.lit = 0;
    this.falls = 0;
    this.lamps = LAMPS.map((l) => ({ ...l, lit: false }));
    this.shadows = SHADOWS.map((s) => ({ ...s, base: s, px: 0, py: 0, pz: 0, leanX: 0, leanZ: 0, alive: true }));
    this.beacon = { lit: false, burning: false };
    const y = groundAt(SPAWN.x, SPAWN.z).y;
    this.player = { x: SPAWN.x, y, z: SPAWN.z, vx: 0, vy: 0, vz: 0, yaw: SPAWN.yaw, grounded: true, gliding: false, coyote: 0, buffer: 0, air: 0, stride: 0, speed: 0 };
    this.mode = 'free'; // free | lighting | fading | waking | finale
    this.modeTime = 0;
    this.target = -1;
    this.moveShadows(0);
  }
  /** Commands the UI may invoke. */
  command(name) {
    if (name === 'start' && this.phase === 'title') { this.reset(); this.phase = 'playing'; this.emit('started'); return true; }
    if (name === 'restart') { this.reset(); this.phase = 'playing'; this.paused = false; this.emit('restarted'); return true; }
    if (name === 'title') { this.reset(); this.phase = 'title'; this.paused = false; this.emit('title'); return true; }
    if (name === 'pause' && this.phase === 'playing') { this.paused = !this.paused; this.emit(this.paused ? 'paused' : 'resumed'); return true; }
    return false;
  }
  /** What E would do right now: { kind: 'lamp'|'beacon'|'dark', index } or null. */
  get prompt() {
    const p = this.player;
    if (this.phase !== 'playing' || this.mode !== 'free') return null;
    for (const l of this.lamps) if (!l.lit && Math.hypot(p.x - l.x, p.z - l.z) < T.reach && Math.abs(p.y - l.y) < 1.6) return { kind: l.index === this.lit ? 'lamp' : 'dark', index: l.index };
    if (!this.beacon.lit && Math.hypot(p.x - BEACON.door.x, p.z - BEACON.door.z) < T.reach) return { kind: this.lit === 5 ? 'beacon' : 'dark', index: 5 };
    return null;
  }

  /** input: { moveX, moveY, yaw, jump (edge), hold, interact (edge) } */
  step(input) {
    if (this.paused) return;
    const dt = STEP;
    this.time += dt; this.modeTime += dt;
    this.moveShadows(dt);
    if (this.phase === 'title') return;
    const p = this.player, free = this.phase === 'playing' && this.mode === 'free';

    if (free && input.interact && p.grounded) this.tryLight();
    if (this.mode === 'lighting') this.tickLighting();
    if (this.mode === 'fading' && this.modeTime >= T.fadeOut) this.respawn();
    if (this.mode === 'waking' && this.modeTime >= T.fadeIn) this.setMode('free');
    if (this.mode === 'finale') this.tickFinale();

    this.movePlayer(dt, this.phase === 'playing' && this.mode === 'free' ? input : null);
    if (this.mode === 'free' && this.phase === 'playing') {
      if (p.y < T.fallY) this.lose('fell');
      else for (const s of this.shadows) {
        if (s.alive && Math.hypot(p.x - s.px, p.z - s.pz) < T.catchRadius && p.y < s.py + 1.5 && p.y + 1.5 > s.py) { this.lose('caught'); break; }
      }
    }
  }
  setMode(mode) { this.mode = mode; this.modeTime = 0; }

  movePlayer(dt, input) {
    const p = this.player;
    if (this.mode === 'fading' && p.y < T.fallY - 6) return;
    let dx = 0, dz = 0;
    if (input) {
      const s = Math.sin(input.yaw), c = Math.cos(input.yaw); // forward is -Z at yaw 0
      dx = -s * input.moveY + c * input.moveX; dz = -c * input.moveY - s * input.moveX;
      const n = Math.hypot(dx, dz); if (n > 1) { dx /= n; dz /= n; }
      if (input.jump) p.buffer = T.buffer;
    }
    p.buffer -= dt; p.coyote -= dt;
    if (p.grounded) { p.coyote = T.coyote; p.air = 0; } else p.air += dt;

    const wants = Math.hypot(dx, dz) > 0.05;
    const wasGliding = p.gliding;
    p.gliding = !!input && !p.grounded && input.hold && p.vy < 1.2 && p.air > 0.16;
    if (p.gliding !== wasGliding) this.emit(p.gliding ? 'glide_start' : 'glide_end');
    const top = p.gliding ? T.glideSpeed : T.runSpeed;
    const accel = p.grounded ? (wants ? T.groundAccel : T.friction) : p.gliding ? T.glideAccel : wants ? T.airAccel : 6;
    const ex = dx * top - p.vx, ez = dz * top - p.vz, en = Math.hypot(ex, ez), k = en > 0 ? Math.min(1, (accel * dt) / en) : 0;
    p.vx += ex * k; p.vz += ez * k;

    if (p.buffer > 0 && p.coyote > 0 && input) { p.vy = T.jumpSpeed; p.grounded = false; p.coyote = 0; p.buffer = 0; p.air = 0; this.emit('jump', { x: p.x, y: p.y, z: p.z }); }
    if (p.gliding && p.vy < -T.glideFall) p.vy += (-T.glideFall - p.vy) * (1 - Math.exp(-T.glideCatch * dt));
    else if (p.gliding) p.vy = approach(p.vy, -T.glideFall, 11 * dt);
    else if (!p.grounded) p.vy = Math.max(-30, p.vy - T.gravity * (p.vy > 0 && input && !input.hold ? 1.7 : 1) * dt);

    p.x += p.vx * dt; p.z += p.vz * dt;
    if (!p.grounded) p.y += p.vy * dt;
    if (p.y > T.fallY) for (const o of SOLIDS) {
      const ox = p.x - o.x, oz = p.z - o.z, d = Math.hypot(ox, oz), r = o.r + 0.34;
      if (d < r && d > 1e-5) { p.x = o.x + (ox / d) * r; p.z = o.z + (oz / d) * r; }
    }
    const g = groundAt(p.x, p.z);
    if (g) {
      const below = g.y - p.y;
      if (p.grounded) {
        if (below < T.stepUp && below > -0.45) p.y = g.y; else if (below <= -0.45) p.grounded = false;
      } else if (below >= 0 && p.vy <= 0 && below < T.mantle) {
        const speed = -p.vy; p.y = g.y; p.vy = 0; p.grounded = true;
        if (p.gliding) { p.gliding = false; this.emit('glide_end'); }
        this.emit('land', { speed, x: p.x, y: p.y, z: p.z });
      } else if (below >= T.mantle && below < 6 + g.isle.r * 0.4) { // met the cliff: stay outside it
        const ox = p.x - g.isle.x, oz = p.z - g.isle.z, d = Math.hypot(ox, oz) || 1, push = g.inside + 0.05;
        p.x += (ox / d) * push; p.z += (oz / d) * push;
      }
    } else if (p.grounded) { p.grounded = false; p.vy = 0; }

    p.speed = Math.hypot(p.vx, p.vz);
    if (wants) { p.yaw += wrap(Math.atan2(-dx, -dz) - p.yaw) * (1 - Math.exp(-(p.gliding ? 5 : T.turn) * dt)); }
    if (this.mode === 'lighting' || this.mode === 'finale') {
      const o = this.target < 5 ? this.lamps[this.target] : BEACON;
      p.yaw += wrap(Math.atan2(-(o.x - p.x), -(o.z - p.z)) - p.yaw) * (1 - Math.exp(-11 * dt));
    }
    if (p.grounded && p.speed > 0.6) {
      const before = Math.floor(p.stride); p.stride += (p.speed * dt) / 1.32;
      if (Math.floor(p.stride) !== before) this.emit('footstep', { x: p.x, y: p.y, z: p.z });
    }
  }

  moveShadows(dt) {
    const p = this.player, hunting = this.phase === 'playing' && this.mode === 'free';
    for (const s of this.shadows) {
      const a = (this.time / s.period) * TAU + s.phase, sn = Math.sin(a), cs = Math.cos(a) * s.b;
      const x = s.x + s.ax * sn - s.az * cs, z = s.z + s.az * sn + s.ax * cs;
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1;
      const pull = hunting && d < 6 ? 1.3 * (1 - d / 6) : 0; // they lean towards company
      const k = 1 - Math.exp(-1.6 * dt);
      s.leanX += ((dx / d) * pull - s.leanX) * k; s.leanZ += ((dz / d) * pull - s.leanZ) * k;
      s.px = x + s.leanX; s.pz = z + s.leanZ;
      const g = groundAt(s.px, s.pz);
      const y = (g ? g.y : s.py - 0.35) + 0.35 + 0.16 * Math.sin(this.time * 1.7 + s.phase);
      s.py += dt ? (y - s.py) * (1 - Math.exp(-6 * dt)) : y - s.py;
    }
  }

  tryLight() {
    const what = this.prompt;
    if (!what) return;
    if (what.kind === 'dark') { this.emit('denied', what); return; }
    this.target = what.index;
    this.setMode(what.kind === 'beacon' ? 'finale' : 'lighting');
    this.emit(what.kind === 'beacon' ? 'beacon_lighting' : 'lamp_lighting', what);
  }
  tickLighting() {
    const l = this.lamps[this.target];
    if (!l.lit && this.modeTime >= T.lightAt) {
      l.lit = true; this.lit++;
      for (const s of this.shadows) if (s.alive && s.lamp === l.index) { s.alive = false; this.emit('shadow_gone', { x: s.px, y: s.py, z: s.pz }); }
      this.emit('lamp_lit', { index: l.index, count: this.lit, x: l.x, y: l.y, z: l.z });
    }
    if (this.modeTime >= T.lightEnd) this.setMode('free');
  }
  tickFinale() {
    if (!this.beacon.lit && this.modeTime >= T.lightAt) { this.beacon.lit = true; this.emit('beacon_lit'); }
    if (!this.beacon.burning && this.modeTime >= T.beaconAt) {
      this.beacon.burning = true;
      for (const s of this.shadows) if (s.alive) { s.alive = false; this.emit('shadow_gone', { x: s.px, y: s.py, z: s.pz }); }
      this.emit('beacon_burning');
    }
    if (this.phase === 'playing' && this.modeTime >= T.wonAt) { this.phase = 'won'; this.emit('won', { seconds: this.time, falls: this.falls }); }
  }
  lose(reason) { this.falls++; if (this.player.gliding) { this.player.gliding = false; this.emit('glide_end'); } this.setMode('fading'); this.emit(reason, { x: this.player.x, y: this.player.y, z: this.player.z }); }
  respawn() {
    const p = this.player, l = this.lit ? this.lamps[this.lit - 1] : null;
    const x = l ? l.x - 1.5 : SPAWN.x, z = l ? l.z + 1.3 : SPAWN.z;
    Object.assign(p, { x, z, y: groundAt(x, z).y, vx: 0, vy: 0, vz: 0, grounded: true, gliding: false, buffer: 0, air: 0, yaw: l ? this.exitYaw(l) : SPAWN.yaw });
    this.setMode('waking'); this.emit('respawn', { index: this.lit - 1, yaw: p.yaw });
  }
  exitYaw(l) { const n = this.lamps[l.index + 1] ?? BEACON; return Math.atan2(-(n.x - l.x), -(n.z - l.z)); }

  getState() {
    const p = this.player, r = (v) => Number(v.toFixed(3));
    return {
      phase: this.phase, paused: this.paused, mode: this.mode, time: r(this.time), lampsLit: this.lit, lampsTotal: 5, falls: this.falls,
      beaconLit: this.beacon.lit, beaconBurning: this.beacon.burning, prompt: this.prompt?.kind ?? null,
      position: [r(p.x), r(p.y), r(p.z)], yaw: r(p.yaw), grounded: p.grounded, gliding: p.gliding, speed: r(p.speed),
      shadowsAlive: this.shadows.filter((s) => s.alive).length, events: [...this.events],
    };
  }
}
