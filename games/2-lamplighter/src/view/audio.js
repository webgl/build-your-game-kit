// Every sound is synthesised. Starts on the first real gesture, as browsers require; the game never waits for it.
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
const SCALE = [293.66, 369.99, 440, 554.37, 659.26, 880];
export function createAudio(game) {
  let ctx, out, wet, windGain, windBand, noise, pad = [];
  const start = (e) => {
    if (ctx || e?.demo || !e?.isTrusted) return;
    try { ctx = new AudioContext(); } catch { return; }
    const rand = createSeededRandom(12), buffer = (s, f) => { const b = ctx.createBuffer(2, ctx.sampleRate * s, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / d.length, rand); } return b; };
    out = ctx.createGain(); out.gain.value = 0.5; const comp = ctx.createDynamicsCompressor(); out.connect(comp).connect(ctx.destination);
    const verb = ctx.createConvolver(); verb.buffer = buffer(2.8, (t, r) => (r() * 2 - 1) * Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.5; wet.connect(verb).connect(out);
    noise = buffer(3, (t, r) => r() * 2 - 1); const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; windBand = ctx.createBiquadFilter(); windBand.type = 'bandpass'; windBand.frequency.value = 320; windBand.Q.value = 0.7; windGain = ctx.createGain(); windGain.gain.value = 0.05; src.connect(windBand).connect(windGain).connect(out); src.start();
    pad = [73.42, 146.83, 220, 293.66, 369.99, 440, 587.33].map((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (i % 3 - 1) * 5; lp.frequency.value = 900; g.gain.value = 0; o.connect(lp).connect(g); g.connect(out); g.connect(wet); o.start(); return g; }); mix();
  };
  const mix = () => { if (ctx) pad.forEach((g, i) => g.gain.setTargetAtTime(i <= game.lit + (game.beacon.burning ? 1 : 0) ? (i < 2 ? 0.05 : 0.021) : 0, ctx.currentTime, 0.9)); };
  const tone = (f, at, len, vol, type = 'sine', to = f) => { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(1e-4, t + len); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len + 0.05); };
  const puff = (freq, len, vol, q = 1, type = 'bandpass', to = freq) => { const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + len); s.connect(f).connect(g).connect(out); s.start(t, (freq % 7) / 4); s.stop(t + len); };
  for (const t of ['pointerdown', 'keydown']) window.addEventListener(t, start);
  const play = (type, fn) => game.on(type, (d) => { if (ctx) fn(d); });
  play('footstep', () => puff(720, 0.07, 0.1, 1.2)); play('jump', () => { puff(500, 0.16, 0.12, 0.8, 'bandpass', 1300); tone(210, 0, 0.13, 0.05, 'sine', 380); }); play('land', ({ speed }) => { puff(260, 0.15, Math.min(0.42, 0.06 + speed * 0.025), 0.7, 'lowpass', 90); });
  play('glide_start', () => puff(380, 0.32, 0.2, 0.9, 'bandpass', 1500)); play('glide_end', () => puff(1100, 0.14, 0.07, 1, 'bandpass', 400));
  play('lamp_lit', ({ index }) => { puff(300, 0.55, 0.34, 0.6, 'bandpass', 2400); [0, 2, 4].forEach((n, i) => { const f = SCALE[(index + n) % 6] * (index + n > 5 ? 2 : 1); tone(f, 0.04 + i * 0.1, 1.9, 0.12); tone(f * 2.76, 0.04 + i * 0.1, 0.5, 0.024); }); mix(); });
  play('beacon_burning', () => { [146.83, 220, 293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => tone(f, i * 0.085, 4.2, 0.1, i < 2 ? 'triangle' : 'sine')); puff(180, 1.5, 0.4, 0.5, 'bandpass', 3000); mix(); });
  play('shadow_gone', () => puff(900, 0.7, 0.09, 2, 'bandpass', 180)); play('caught', () => { tone(170, 0, 0.7, 0.24, 'sawtooth', 42); puff(320, 0.6, 0.3, 0.8, 'lowpass', 70); }); play('fell', () => puff(900, 0.6, 0.2, 0.6, 'bandpass', 150)); play('denied', () => { tone(185, 0, 0.13, 0.1, 'triangle'); tone(156, 0.12, 0.2, 0.1, 'triangle'); });
  for (const e of ['restarted', 'title']) game.on(e, mix);
  return { update() { if (!ctx) return; const p = game.player, k = Math.min(1, Math.hypot(p.vx, p.vy, p.vz) / 14); windGain.gain.setTargetAtTime(0.03 + (p.grounded ? 0.01 : 0.12) * k, ctx.currentTime, 0.2); windBand.frequency.setTargetAtTime(280 + k * 520, ctx.currentTime, 0.25); } };
}
