// Bubbles, silt and living light. Everything here answers a confirmed event from the rules, or the frame time.
import * as THREE from 'three';
import { A3GameVfxDirector, A3GameVfxPreset } from '../vendor/a3game/engine/vfx-kit.js';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { BEACON, ISLANDS, edgeRadius, topHeight, trailDistance } from '../mechanics/layout.js';
import { LAMPLIGHT, lampColor, shared } from './light.js';

/** A pool of bubbles that rise, wobble and grow a little. */
function createBubbles(scene, max = 900) {
  const rand = createSeededRandom(414), pos = new Float32Array(max * 3), info = new Float32Array(max * 4), vel = new Float32Array(max * 3), life = new Float32Array(max), age = new Float32Array(max).fill(1e9), size = new Float32Array(max), uPx = { value: 1 }; let next = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('info', new THREE.BufferAttribute(info, 4));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx },
    vertexShader: 'attribute vec4 info; uniform float uPx; varying float vA; varying vec3 vT; void main(){ vec4 mv = viewMatrix * vec4(position, 1.0); float d = -mv.z; vA = info.y * smoothstep(0.7, 2.2, d) * exp(-d * 0.012); vT = vec3(info.z, info.w, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = info.y > 0.0 ? clamp(uPx * 1.07 * info.x / max(0.1, d), 1.6, 90.0) : 0.0; }',
    fragmentShader: 'varying float vA; varying vec3 vT; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p); if (r > 1.0 || vA < 0.01) discard; float rim = smoothstep(0.62, 0.93, r) * smoothstep(1.0, 0.94, r), glint = smoothstep(0.3, 0.05, length(p - vec2(-0.38, -0.42))), low = smoothstep(0.4, 0.0, length(p - vec2(0.3, 0.42))); vec3 c = mix(vec3(0.55, 0.95, 1.0), vT, 0.35) * (0.10 + rim * 1.1 + low * 0.35) + vec3(1.2) * glint; gl_FragColor = vec4(c, vA * clamp(0.10 + rim * 0.85 + glint + low * 0.3, 0.0, 1.0)); }' })); pts.frustumCulled = false; pts.renderOrder = 8; scene.add(pts);
  return {
    uPx, add(x, y, z, { n = 1, spread = 0.1, up = 1.6, burst = 0.4, s = [0.03, 0.09], t = [1.2, 2.6], tint = null } = {}) { for (let i = 0; i < n; i++) { const k = next++ % max, a = rand() * 6.283, q = Math.sqrt(rand()), e = rand() * 2 - 1; pos.set([x + Math.cos(a) * q * spread, y + e * spread, z + Math.sin(a) * q * spread], k * 3); vel.set([Math.cos(a) * q * burst, up * (0.6 + rand() * 0.8), Math.sin(a) * q * burst], k * 3); life[k] = t[0] + rand() * (t[1] - t[0]); size[k] = s[0] + (s[1] - s[0]) * rand() ** 2; age[k] = 0; info[k * 4 + 2] = tint ? tint.r : 0.8; info[k * 4 + 3] = tint ? tint.g : 1; } },
    update(dt, time) { for (let k = 0; k < max; k++) { if (age[k] > life[k]) { info[k * 4 + 1] = 0; continue; } age[k] += dt; const t = age[k] / life[k], j = k * 3, drag = Math.exp(-1.7 * dt), rise = 1.5 + size[k] * 9; vel[j] *= drag; vel[j + 2] *= drag; vel[j + 1] += (rise - vel[j + 1]) * (1 - Math.exp(-1.6 * dt)); pos[j] += (vel[j] + Math.sin(time * 5 + k * 1.7) * 0.28) * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += (vel[j + 2] + Math.cos(time * 4.3 + k * 2.3) * 0.28) * dt; info[k * 4] = size[k] * Math.min(1, 0.35 + age[k] * 5) * (1 + t * 0.35); info[k * 4 + 1] = Math.min(1, (1 - t) * 4); } g.attributes.position.needsUpdate = g.attributes.info.needsUpdate = true; },
  };
}

export function createEffects(scene, game, lamps, character) {
  const fx = new A3GameVfxDirector({ seed: 911 }), bubbles = createBubbles(scene), tint = [0, 1, 2, 3, 4, 5].map(lampColor); scene.add(fx.container);
  const mote = { maxParticles: 260, lifetime: [1.1, 2.8], size: [0.03, 0.085], sizeOverLife: [1, 0.2], opacityOverLife: [1, 0], speed: [0.7, 3.2], gravity: [0, 0.35, 0], drag: 1.5, turbulence: { intensity: 1.3, frequency: 0.7, speed: 0.6 }, blending: 'additive', appearance: 'gradient', intensity: 2.1 };
  fx.registerAll({
    ...Object.fromEntries(tint.map((c, i) => [`motes${i}`, { ...mote, colorStart: [`#${c.getHexString()}`, '#ffffff'], colorEnd: [`#${c.getHexString()}`] }])),
    ...Object.fromEntries(tint.map((c, i) => [`ring${i}`, { ...A3GameVfxPreset.SHOCK_RING, lifetime: [1.0, 1.15], size: [1.4, 1.6], sizeOverLife: [0.3, 5.2], opacityOverLife: [0.1, 0], colorStart: [`#${c.getHexString()}`], colorEnd: [`#${c.getHexString()}`], intensity: 0.7 }])),
    spark: { ...mote, lifetime: [0.7, 1.7], size: [0.018, 0.045], speed: [0.1, 0.4], colorStart: ['#c9fff4', '#7dffe6'], colorEnd: ['#2a7dff'], emitterRadius: [0, 0.06], intensity: 2.4 },
    silt: { ...A3GameVfxPreset.FOOT_DUST, maxParticles: 170, lifetime: [0.8, 1.7], colorStart: ['#cdbf9f', '#b3a68e'], colorEnd: ['#3d6273'], gravity: [0, 0.12, 0], drag: 2.4, intensity: 0.5 },
    ink: { maxParticles: 260, lifetime: [0.9, 1.8], size: [0.35, 0.95], sizeOverLife: [0.6, 1.9], opacityOverLife: [0.5, 0], colorStart: ['#04101f', '#0a1b33'], colorEnd: ['#0c3a52'], speed: [0.4, 1.8], drag: 1.9, gravity: [0, 0.25, 0], turbulence: { intensity: 0.8, frequency: 0.7, speed: 0.5 }, emitterRadius: [0.1, 0.6], emitterShape: 'sphere', blending: 'normal', appearance: 'gradient' },
  });
  const up = [0, 1, 0], v = new THREE.Vector3(), rand = createSeededRandom(606);
  game.on('lamp_lit', ({ index, x, y, z }) => { const at = lamps.all[index].top; fx.play(`motes${index}`, { position: at, direction: up, spread: 1.6, count: 110 }); fx.play(`ring${index}`, { position: at, count: 1 }); bubbles.add(at.x, at.y, at.z, { n: 46, spread: 0.5, burst: 2.6, up: 1.8, s: [0.04, 0.17], t: [1.6, 3.6], tint: tint[index] }); bubbles.add(x, y + 0.3, z, { n: 40, spread: 0.9, burst: 1.2, up: 1.6, s: [0.03, 0.12], t: [2, 4], tint: tint[index] }); });
  game.on('beacon_lit', () => { bubbles.add(BEACON.door.x, BEACON.door.y ?? BEACON.y + 1.4, BEACON.door.z, { n: 60, spread: 1.0, burst: 1.0, s: [0.05, 0.2], t: [2, 4.5] }); fx.play('spark', { position: character.tip, count: 50, scale: 1.6 }); });
  game.on('beacon_burning', () => { const at = lamps.all[5].top; fx.play('motes5', { position: at, direction: up, spread: 1.6, count: 190, scale: 3 }); fx.play('ring5', { position: at, count: 1, scale: 2 }); bubbles.add(at.x, at.y - 9, at.z, { n: 220, spread: 5.5, burst: 2.5, up: 2.4, s: [0.08, 0.42], t: [3, 6.5], tint: tint[5] }); });
  game.on('shadow_gone', ({ x, y, z }) => { fx.play('ink', { position: [x, y + 0.6, z], count: 26 }); bubbles.add(x, y + 0.7, z, { n: 34, spread: 0.7, burst: 1.8, s: [0.03, 0.12] }); });
  game.on('caught', ({ x, y, z }) => { fx.play('ink', { position: [x, y + 0.9, z], count: 46 }); bubbles.add(x, y + 1.2, z, { n: 70, spread: 0.4, burst: 2.4, up: 2.4, s: [0.03, 0.15] }); });
  game.on('land', ({ speed, x, y, z }) => { if (speed < 0.5) return; fx.play('silt', { position: [x, y + 0.08, z], count: Math.round(9 + speed * 1.5), scale: 1.25, direction: up, spread: 1.6 }); bubbles.add(x, y + 0.2, z, { n: 7, spread: 0.35, burst: 0.9, s: [0.02, 0.07] }); });
  game.on('jump', ({ x, y, z }) => { fx.play('silt', { position: [x, y + 0.06, z], count: 11, direction: up, spread: 1.5 }); bubbles.add(x, y + 0.3, z, { n: 16, spread: 0.3, burst: 0.7, up: 0.6, s: [0.025, 0.09], t: [0.9, 1.9] }); });
  game.on('footstep', ({ x, y, z }) => { fx.play('silt', { position: [x, y + 0.05, z], count: 3, scale: 0.8, direction: up, spread: 1.2 }); });
  game.on('glide_start', () => { const p = game.player; bubbles.add(p.x, p.y + 2.7, p.z, { n: 22, spread: 0.9, burst: 0.8, up: 0.4, s: [0.02, 0.09], tint: new THREE.Color('#ff9ae0') }); });

  // Plankton sleeps over the reefs until a lantern reaches it, then drifts in that lantern's colour.
  const pos = [], seed = []; for (const is of ISLANDS) for (let i = 0; i < (is.big ? 110 : 14); i++) { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * edgeRadius(is, a) * 1.15, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; pos.push(x, topHeight(is, x, z) + 0.3 + rand() * 4.2, z); seed.push(rand() * 100); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const plankton = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uPx: { value: 1 } },
    vertexShader: `attribute float seed; uniform float uTime, uPx; varying float vA; varying vec3 vC; ${LAMPLIGHT}
      void main(){ vec3 q = position + vec3(sin(uTime * 0.35 + seed), sin(uTime * 0.5 + seed * 1.7) * 0.7, cos(uTime * 0.3 + seed * 1.3)); float ring, l = lampAt(position, vC, ring); vA = (l * 0.75 + ring) * (0.45 + 0.55 * sin(uTime * 0.9 + seed * 3.0)); vec4 mv = modelViewMatrix * vec4(q, 1.0); vA *= smoothstep(0.8, 3.0, -mv.z); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * 0.1 / -mv.z, 1.5, 24.0); }`,
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(vC, vec3(1.0), 0.25) * 1.9, max(0.0, vA) * pow(1.0 - r, 1.8)); }' })); plankton.frustumCulled = false; scene.add(plankton);

  // A few vents breathe steady chains of bubbles, well off the path.
  const vents = []; for (const is of ISLANDS) if (is.big) for (let i = 0, tries = 0; i < 2 && tries < 60; tries++) { const a = rand() * 6.283, d = is.r * (0.55 + rand() * 0.35), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; if (trailDistance(x, z) < 4) continue; vents.push({ x, y: topHeight(is, x, z), z, t: rand() * 3 }); i++; }
  let spark = 0, breath = 0.8;
  return { fx, bubbles, resize(h) { plankton.material.uniforms.uPx.value = h; bubbles.uPx.value = h; }, update(dt, camera, pos, time) {
    const p = game.player, m = character.vent; spark += dt * (3 + p.speed * 1.4 + (p.gliding ? 8 : 0)); while (spark > 1) { spark--; fx.play('spark', { position: character.tip, count: 1 }); }
    breath += dt; if (breath > (p.grounded && p.speed > 1 ? 1.25 : 1.9)) { breath = 0; } if (breath < 0.42 && dt) { const n = rand() < dt * 26 ? 1 : 0; if (n) bubbles.add(m.x, m.y, m.z, { n: 1, spread: 0.05, burst: 0.25, up: 1.3, s: [0.035, 0.12], t: [1.4, 2.8] }); }
    if (p.gliding && dt && rand() < dt * 16) bubbles.add(pos.x, pos.y + 2.4, pos.z, { n: 1, spread: 0.9, up: 0.3, s: [0.015, 0.05], t: [0.8, 1.6], tint: tint[1] });
    for (const w of vents) { w.t -= dt; if (w.t < 0) { const on = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) < 45; w.t = 0.16 + 0.1 * rand(); if (on && Math.sin(time * 0.7 + w.x) > -0.3) bubbles.add(w.x, w.y, w.z, { n: 1, spread: 0.08, up: 1.2, burst: 0.1, s: [0.03, 0.13], t: [3, 5] }); } }
    bubbles.update(dt, time); fx.update(dt, camera);
  } };
}
