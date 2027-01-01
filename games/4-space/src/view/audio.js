// Every sound is synthesised, as heard from inside a helmet: breath, radio pips, muffled boots, a jet, and a very low hum near a black hole.
// Starts on the first real gesture, as browsers require; the game never waits for it.
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
const SCALE = [261.63, 329.63, 392, 493.88, 587.33, 739.99]; // C major with a raised fourth on top: open and weightless
export function createAudio(game) {
  let ctx, out, wet, noise, jet, jetBand, breath, dread, rumble, pad = [];
  const start = (e) => {
    if (ctx || e?.demo || !e?.isTrusted) return;
    try { ctx = new AudioContext(); } catch { return; }
    const rand = createSeededRandom(12), buffer = (s, f) => { const b = ctx.createBuffer(2, ctx.sampleRate * s, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / d.length, rand); } return b; };
    out = ctx.createGain(); out.gain.value = 0.5; const comp = ctx.createDynamicsCompressor(); out.connect(comp).connect(ctx.destination);
    const verb = ctx.createConvolver(); verb.buffer = buffer(5.5, (t, r) => (r() * 2 - 1) * Math.pow(1 - t, 2.6)); wet = ctx.createGain(); wet.gain.value = 0.7; wet.connect(verb).connect(out);
    noise = buffer(3, (t, r) => r() * 2 - 1);
    const hiss = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return [g, b]; };
    [jet, jetBand] = hiss('bandpass', 420, 0.5); [breath] = hiss('bandpass', 950, 1.6); [rumble] = hiss('lowpass', 95, 0.8);
    dread = ctx.createGain(); dread.gain.value = 0; for (const f of [41, 43.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 130; o.connect(lp).connect(dread); o.start(); } dread.connect(out);
    pad = [65.41, 130.81, 196, 293.66, 329.63, 493.88, 739.99].map((f, i) => { const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.frequency.value = 700; g.gain.value = 0; for (const det of [-6, 5]) { const o = ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = det + (i % 3 - 1) * 3; o.connect(lp); o.start(); } lp.frequency.value = i < 2 ? 220 : 900; lp.connect(g); g.connect(out); g.connect(wet); return g; }); mix();
  };
  const mix = () => { if (ctx) pad.forEach((g, i) => g.gain.setTargetAtTime(i <= game.lit + 1 + (game.beacon.burning ? 1 : 0) ? (i < 2 ? 0.045 : 0.014) : 0, ctx.currentTime, 1.4)); };
  const tone = (f, at, len, vol, type = 'sine', to = f) => { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(1e-4, t + len); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len + 0.05); };
  const puff = (freq, len, vol, q = 1, type = 'bandpass', to = freq, at = 0) => { const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + len); s.connect(f).connect(g).connect(out); s.start(t, (freq % 7) / 4); s.stop(t + len); };
  for (const t of ['pointerdown', 'keydown']) window.addEventListener(t, start);
  const play = (type, fn) => game.on(type, (d) => { if (ctx) fn(d); });
  play('footstep', () => { puff(150, 0.09, 0.22, 0.8, 'lowpass', 70); puff(1900, 0.03, 0.018, 2); }); play('jump', () => { puff(700, 0.2, 0.12, 0.7, 'bandpass', 1900); tone(98, 0, 0.16, 0.12, 'sine', 196); }); play('land', ({ speed }) => puff(170, 0.2, Math.min(0.5, 0.1 + speed * 0.03), 0.7, 'lowpass', 55));
  play('glide_start', () => puff(260, 0.4, 0.26, 0.7, 'bandpass', 1300)); play('glide_end', () => puff(900, 0.25, 0.1, 0.8, 'bandpass', 240));
  play('lamp_lighting', () => { tone(196, 0, 0.6, 0.05, 'sawtooth', 784); for (let i = 0; i < 6; i++) puff(2600 + i * 260, 0.03, 0.05, 5, 'bandpass', 2000, 0.08 + i * 0.075); }); // panels ratchet open
  play('lamp_lit', ({ index }) => { puff(220, 0.9, 0.34, 0.6, 'bandpass', 2600); tone(65.4, 0, 1.4, 0.24, 'sine', 49); [0, 2, 4, 5].forEach((n, i) => { const f = SCALE[(index + n) % 6] * (index + n > 5 ? 2 : 1); tone(f, 0.03 + i * 0.09, 2.6, 0.085, 'triangle'); tone(f * 2, 0.03 + i * 0.09, 1.2, 0.03); }); for (const at of [1.0, 1.14]) tone(1567.98, at, 0.07, 0.035); mix(); });
  play('beacon_lit', () => { for (const [i, at] of [0, 0.55, 1.1, 1.65].entries()) tone(i === 3 ? 1318.5 : 880, at, 0.16, 0.06); puff(3200, 1.7, 0.08, 0.6, 'highpass', 5000); });
  play('beacon_burning', () => { puff(90, 6, 0.95, 0.6, 'lowpass', 420); puff(420, 5, 0.32, 0.5, 'bandpass', 180); [130.81, 196, 261.63, 329.63, 392, 493.88, 587.33, 739.99].forEach((f, i) => tone(f, 0.25 + i * 0.12, 5.5, 0.085, i < 3 ? 'sawtooth' : 'triangle')); mix(); });
  play('shadow_gone', () => { tone(660, 0, 0.9, 0.05, 'sine', 55); puff(1600, 0.8, 0.08, 1.5, 'bandpass', 120); }); play('caught', () => { tone(220, 0, 1.0, 0.24, 'sawtooth', 28); puff(600, 0.9, 0.3, 0.8, 'lowpass', 45); }); play('fell', () => { puff(700, 0.8, 0.18, 0.6, 'bandpass', 110); tone(523, 0, 0.7, 0.05, 'sine', 90); }); play('denied', () => { tone(233, 0, 0.1, 0.09, 'square'); tone(185, 0.13, 0.16, 0.09, 'square'); });
  for (const e of ['restarted', 'title']) game.on(e, mix);
  return { update(time, burn = 0, flight = -1) { if (!ctx) return; const p = game.player, now = ctx.currentTime; let near = 99; for (const s of game.shadows) if (s.alive) near = Math.min(near, Math.hypot(s.px - p.x, s.pz - p.z));
    jet.gain.setTargetAtTime(burn * 0.3, now, 0.05); jetBand.frequency.setTargetAtTime(360 + burn * 380, now, 0.08); breath.gain.setTargetAtTime(Math.pow(Math.max(0, Math.sin(time * 1.7)), 3) * 0.018, now, 0.08); dread.gain.setTargetAtTime(0.22 * Math.pow(Math.max(0, 1 - near / 9), 1.6), now, 0.25); rumble.gain.setTargetAtTime(flight >= 0 ? 0.9 * Math.exp(-flight * 0.22) : 0, now, 0.2); } };
}
