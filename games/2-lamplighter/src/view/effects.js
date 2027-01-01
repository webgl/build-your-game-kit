// Particles, all fired by confirmed mechanic events through the vendored A3 effects director.
import * as THREE from 'three';
import { A3GameVfxDirector, A3GameVfxPreset } from '../vendor/a3game/engine/vfx-kit.js';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { ISLANDS, edgeRadius, topHeight } from '../mechanics/layout.js';
import { LAMPLIGHT, shared } from './light.js';

export function createEffects(scene, game, lamps, character) {
  const fx = new A3GameVfxDirector({ seed: 911 }); scene.add(fx.container);
  fx.registerAll({
    sparks: { ...A3GameVfxPreset.BULLET_IMPACT, maxParticles: 220, lifetime: [0.5, 1.3], size: [0.035, 0.085], speed: [2.2, 6.5], gravity: [0, -6.5, 0], drag: 1.3, colorStart: ['#fff0c0', '#ffc05a'], colorEnd: ['#ff5a1f'], intensity: 3 },
    ring: { ...A3GameVfxPreset.SHOCK_RING, lifetime: [0.5, 0.6], size: [1.3, 1.5], sizeOverLife: [0.3, 4.2], opacityOverLife: [0.3, 0], colorStart: ['#ffb060'], colorEnd: ['#ff7a2a'], intensity: 0.8 },
    embers: { maxParticles: 260, lifetime: [0.7, 1.9], size: [0.022, 0.06], sizeOverLife: [1, 0.1], opacityOverLife: [1, 0], colorStart: ['#ffd98a', '#ffa040'], colorEnd: ['#e0401a'], speed: [0.1, 0.5], direction: [[-0.6, 0.6], [0.4, 1], [-0.6, 0.6]], gravity: [0, 0.5, 0], drag: 0.8, turbulence: { intensity: 1.6, frequency: 1.1, speed: 1 }, emitterRadius: [0, 0.05], blending: 'additive', appearance: 'gradient', intensity: 3.2 },
    dust: { ...A3GameVfxPreset.FOOT_DUST, maxParticles: 140, colorStart: ['#e8c0a8', '#d8a898'], colorEnd: ['#8a6a88'], gravity: [0, 0.2, 0], intensity: 0.75 },
    smoke: { maxParticles: 420, lifetime: [0.7, 1.5], size: [0.3, 0.75], sizeOverLife: [0.7, 1.7], opacityOverLife: [0.42, 0], colorStart: ['#1a0f36', '#24154a'], colorEnd: ['#3a2466'], speed: [0.1, 0.5], direction: [[-1, 1], [-0.2, 0.7], [-1, 1]], drag: 0.6, turbulence: { intensity: 0.7, frequency: 0.8, speed: 0.6 }, emitterRadius: [0.2, 0.7], emitterShape: 'sphere', blending: 'normal', appearance: 'gradient' },
    burst: { maxParticles: 160, lifetime: [0.5, 1.2], size: [0.2, 0.6], sizeOverLife: [1, 1.8], opacityOverLife: [0.7, 0], colorStart: ['#5a35a0', '#2a1650'], colorEnd: ['#ffae6a'], speed: [1, 4], drag: 2.4, gravity: [0, 1.4, 0], blending: 'normal', appearance: 'gradient' },
    wind: { maxParticles: 90, lifetime: [0.35, 0.7], size: [0.02, 0.035], opacityOverLife: [0.4, 0], colorStart: ['#ffe6d6'], speed: [0.1, 0.3], stretchBySpeed: { factor: 9, maxStretch: 26 }, renderMode: 'stretched', blending: 'additive', intensity: 0.8 },
  });
  const up = [0, 1, 0], v = new THREE.Vector3();
  game.on('lamp_lit', ({ index }) => { const at = lamps.all[index].top; fx.play('sparks', { position: at, direction: up, spread: 1.1, count: 80 }); fx.play('ring', { position: at, count: 1 }); fx.play('embers', { position: at, count: 50, scale: 1.7 }); });
  game.on('beacon_lit', () => fx.play('embers', { position: character.tip, count: 60, scale: 1.6 }));
  game.on('beacon_burning', () => { const at = lamps.all[5].top; fx.play('sparks', { position: at, direction: up, spread: 1.4, count: 160, scale: 2.8 }); fx.play('ring', { position: at, count: 2, scale: 4 }); });
  game.on('shadow_gone', ({ x, y, z }) => fx.play('burst', { position: [x, y + 1, z], count: 44 }));
  game.on('caught', ({ x, y, z }) => fx.play('burst', { position: [x, y + 0.9, z], count: 60 }));
  game.on('land', ({ speed, x, y, z }) => { if (speed > 2) fx.play('dust', { position: [x, y + 0.08, z], count: Math.round(8 + speed * 1.4), scale: 1.15, direction: up, spread: 1.6 }); });
  game.on('jump', ({ x, y, z }) => fx.play('dust', { position: [x, y + 0.06, z], count: 10, direction: up, spread: 1.5 }));
  game.on('footstep', ({ x, y, z }) => fx.play('dust', { position: [x, y + 0.05, z], count: 3, scale: 0.75, direction: up, spread: 1.2 }));
  game.on('glide_start', () => fx.play('embers', { position: character.tip, count: 14 }));

  // Fireflies sleep in the grass until a lamp reaches them.
  const rand = createSeededRandom(606), pos = [], seed = [];
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 62 : 8); i++) { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * edgeRadius(is, a), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; pos.push(x, topHeight(is, x, z) + 0.35 + rand() * 2.4, z); seed.push(rand() * 100); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const flies = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uPx: { value: 1 } },
    vertexShader: `attribute float seed; uniform float uTime, uPx; varying float vA; ${LAMPLIGHT}
      void main(){ vec3 q = position + vec3(sin(uTime * 0.6 + seed), sin(uTime * 0.9 + seed * 1.7) * 0.5, cos(uTime * 0.5 + seed * 1.3)) * 0.8; vA = lamplight(position).x * pow(0.5 + 0.5 * sin(uTime * 1.9 + seed * 3.0), 2.0); vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * 0.085 / -mv.z, 1.5, 26.0); }`,
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.86, 0.34) * 2.6, vA * pow(1.0 - r, 1.7)); }' })); flies.frustumCulled = false; scene.add(flies);
  let ember = 0, smoke = 0, gust = 0;
  return { fx, resize(h) { flies.material.uniforms.uPx.value = h; }, update(dt, camera, pos) {
    const p = game.player; ember += dt * (4 + p.speed * 1.6 + (p.gliding ? 8 : 0)); while (ember > 1) { ember--; fx.play('embers', { position: character.tip, count: 1 }); }
    smoke += dt * 9; while (smoke > 1) { smoke--; for (const s of game.shadows) if (s.alive && Math.hypot(s.px - camera.position.x, s.pz - camera.position.z) < 55) fx.play('smoke', { position: [s.px, s.py + 0.5, s.pz], count: 1 }); }
    if (p.gliding) { gust += dt * 42; while (gust > 1) { gust--; const a = rand() * 6.283, r = 1.6 + rand() * 3.2; v.set(p.vx * 0.45 + Math.cos(a) * r, 0.9 + Math.sin(a) * r * 0.8, p.vz * 0.45 + Math.cos(a + 2) * r).add(pos); fx.play('wind', { position: v, count: 1, direction: [-p.vx, 1.2, -p.vz], spread: 0.02 }); } }
    fx.update(dt, camera);
  } };
}
