// Particles, all fired by confirmed mechanic events through the vendored A3 effects director.
import * as THREE from 'three';
import { A3GameVfxDirector, A3GameVfxPreset } from '../vendor/a3game/engine/vfx-kit.js';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { BEACON, ISLANDS, edgeRadius, topHeight } from '../mechanics/layout.js';
import { LAMPLIGHT, shared } from './light.js';

export function createEffects(scene, game, lamps, character, rocket) {
  const fx = new A3GameVfxDirector({ seed: 911 }); scene.add(fx.container);
  fx.registerAll({
    sparks: { ...A3GameVfxPreset.BULLET_IMPACT, maxParticles: 260, lifetime: [0.8, 2.0], size: [0.03, 0.075], speed: [1.6, 5.6], gravity: [0, -1.5, 0], drag: 1.0, colorStart: ['#fff6d8', '#ffd76a'], colorEnd: ['#ff9a1f'], intensity: 2.6 },
    motes: { maxParticles: 260, lifetime: [0.7, 1.9], size: [0.02, 0.05], sizeOverLife: [1, 0.1], opacityOverLife: [1, 0], colorStart: ['#fff0c0', '#ffcf5a'], colorEnd: ['#e08a1a'], speed: [0.1, 0.5], direction: [[-0.6, 0.6], [-0.2, 0.6], [-0.6, 0.6]], drag: 0.8, turbulence: { intensity: 0.9, frequency: 1.1, speed: 0.7 }, emitterRadius: [0, 0.05], blending: 'additive', appearance: 'gradient', intensity: 2.4 },
    dust: { ...A3GameVfxPreset.FOOT_DUST, maxParticles: 190, lifetime: [0.7, 1.5], colorStart: ['#cfc8bd', '#a8a198'], colorEnd: ['#6a645d'], gravity: [0, -0.7, 0], intensity: 0.7 },
    exhaust: { maxParticles: 260, lifetime: [0.35, 0.9], size: [0.07, 0.16], sizeOverLife: [0.7, 2.4], opacityOverLife: [0.5, 0], colorStart: ['#ffe2a0', '#ffc04a'], colorEnd: ['#8a7a6c'], speed: [2.4, 4.2], drag: 1.6, blending: 'additive', appearance: 'gradient', intensity: 0.9 },
    fade: { maxParticles: 260, lifetime: [0.6, 1.4], size: [0.03, 0.09], sizeOverLife: [1, 0.2], opacityOverLife: [1, 0], colorStart: ['#fff0cc', '#ffb03a'], colorEnd: ['#ff5a1a'], speed: [0.8, 3.4], drag: 1.6, blending: 'additive', appearance: 'gradient', intensity: 1.8 },
    vapour: { maxParticles: 220, lifetime: [1.2, 2.4], size: [0.5, 1.1], sizeOverLife: [0.6, 2.2], opacityOverLife: [0.34, 0], colorStart: ['#ffffff', '#e8e2d8'], colorEnd: ['#a8a29a'], speed: [0.6, 1.8], drag: 1.1, gravity: [0, -0.5, 0], turbulence: { intensity: 0.5, frequency: 0.5, speed: 0.5 }, blending: 'normal', appearance: 'gradient' },
    billow: { maxParticles: 620, lifetime: [2.6, 5.4], size: [1.5, 3.2], sizeOverLife: [0.5, 2.5], opacityOverLife: [0.62, 0], colorStart: ['#ffe3b0', '#f7ead6', '#d9cfc2'], colorEnd: ['#8c847b', '#a59d92'], speed: [3.5, 9], drag: 1.15, gravity: [0, 0.35, 0], turbulence: { intensity: 0.9, frequency: 0.25, speed: 0.5 }, emitterRadius: [0.4, 1.4], blending: 'normal', appearance: 'gradient' },
  });
  fx.registerAll({ contrail: { maxParticles: 520, lifetime: [5, 9], size: [0.9, 1.6], sizeOverLife: [0.7, 3.2], opacityOverLife: [0.3, 0], colorStart: ['#ffe9c2', '#efe6da'], colorEnd: ['#8c847b'], speed: [0.1, 0.5], drag: 0.6, turbulence: { intensity: 0.25, frequency: 0.2, speed: 0.4 }, emitterRadius: [0.1, 0.4], blending: 'normal', appearance: 'gradient' } });
  const up = [0, 1, 0], v = new THREE.Vector3(), rand = createSeededRandom(606);
  game.on('lamp_lit', ({ index }) => { const at = lamps.all[index].top; fx.play('sparks', { position: at, direction: up, spread: 1.5, count: 90 }); fx.play('motes', { position: at, count: 60, scale: 1.9 }); });
  game.on('beacon_lit', () => fx.play('motes', { position: character.tip, count: 60, scale: 1.6 }));
  game.on('shadow_gone', ({ x, y, z }) => fx.play('fade', { position: [x, y + 1.1, z], count: 70, direction: up, spread: 3.1 }));
  game.on('caught', ({ x, y, z }) => fx.play('fade', { position: [x, y + 0.9, z], count: 80, direction: up, spread: 3.1 }));
  game.on('land', ({ speed, x, y, z }) => { if (speed > 2) fx.play('dust', { position: [x, y + 0.08, z], count: Math.round(10 + speed * 1.6), scale: 1.2, direction: up, spread: 1.6 }); });
  game.on('jump', ({ x, y, z }) => fx.play('dust', { position: [x, y + 0.06, z], count: 14, direction: up, spread: 1.5 }));
  game.on('footstep', ({ x, y, z }) => fx.play('dust', { position: [x, y + 0.05, z], count: 4, scale: 0.8, direction: up, spread: 1.2 }));

  // Star motes hang over the dust once a beacon has reached them.
  const pos = [], seed = [];
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 70 : 8); i++) { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * edgeRadius(is, a), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; pos.push(x, topHeight(is, x, z) + 0.3 + rand() * 2.8, z); seed.push(rand() * 100); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uPx: { value: 1 } },
    vertexShader: `attribute float seed; uniform float uTime, uPx; varying float vA; ${LAMPLIGHT}
      void main(){ vec3 q = position + vec3(sin(uTime * 0.3 + seed), sin(uTime * 0.4 + seed * 1.7) * 0.5, cos(uTime * 0.27 + seed * 1.3)) * 0.6; vA = lamplight(position).x * (0.45 + 0.4 * sin(uTime * 0.9 + seed * 3.0)); vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * 0.055 / -mv.z, 1.5, 18.0); }`,
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.88, 0.55) * 1.8, vA * pow(1.0 - r, 1.7)); }' })); motes.frustumCulled = false; scene.add(motes);
  let mote = 0, burn = 0, steam = 0, smoke = 0, puff = 0;
  return { fx, resize(h) { motes.material.uniforms.uPx.value = h; }, update(dt, camera) {
    const p = game.player; mote += dt * (3 + p.speed * 1.2); while (mote > 1) { mote--; fx.play('motes', { position: character.tip, count: 1 }); }
    if (character.burn > 0.35) { burn += dt * 85; while (burn > 1) { burn--; const o = character.pods[rand() > 0.5 ? 1 : 0]; v.copy(o.at); fx.play('exhaust', { position: v, count: 1, direction: [-p.vx * 0.22, -1, -p.vz * 0.22], spread: 0.16 }); } }
    // Before launch the tanks vent. At launch the exhaust hits the pad and rolls outward, then climbs after the ship.
    const cold = game.beacon.lit && !game.beacon.burning; if (cold) { steam += dt * 46; while (steam > 1) { steam--; const a = rand() * 6.283, y = rand() > 0.5 ? 1.2 : 6.6; fx.play('vapour', { position: [BEACON.x + Math.sin(a) * 1.7, BEACON.y + y, BEACON.z + Math.cos(a) * 1.7], count: 1, direction: [Math.sin(a), -0.15, Math.cos(a)], spread: 0.3 }); } }
    const t = rocket.flight; if (t >= 0 && t < 6.5) { smoke += dt * (t < 2.6 ? 120 : 46); while (smoke > 1) { smoke--; const a = rand() * 6.283, low = rand() < Math.max(0.12, 1 - rocket.height / 16); if (low) fx.play('billow', { position: [BEACON.x + Math.sin(a) * 2.2, BEACON.y + 0.9, BEACON.z + Math.cos(a) * 2.2], count: 1, direction: [Math.sin(a), 0.06 + rand() * 0.22, Math.cos(a)], spread: 0.25 }); } }
    if (t > 1.6 && t < 13) { puff += dt * 40; while (puff > 1) { puff--; v.copy(rocket.engine).addScaledVector(rocket.velocity, -rand() * dt); fx.play('contrail', { position: v, count: 1, scale: 1 + Math.min(2.2, t * 0.12) }); } }
    fx.update(dt, camera);
  } };
}
