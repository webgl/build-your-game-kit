// The five street lamps: iron, glass, a flame, a halo, a real light, and the reach that wakes the island.
import * as THREE from 'three';
import { createRadialGradientTexture } from '../vendor/a3game/engine/visual-kit.js';
import { BEACON, LAMPS } from '../mechanics/layout.js';
import { NOISE, enchant, shared } from './light.js';
import { Kit } from './kit.js';

export function flameMaterial(seed = 0) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uPower: { value: 1 }, uSeed: { value: seed } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); c.xy += position.xy * s; gl_Position = projectionMatrix * c; }',
    fragmentShader: `uniform float uTime, uPower, uSeed; varying vec2 vUv; ${NOISE}
      void main(){ vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y); float n = vnoise(vec2(p.x * 2.2 + uSeed, p.y * 2.6 - uTime * 3.4)) - 0.5; p.x += n * 0.75 * p.y;
        float w = 0.62 * pow(max(0.0, 1.0 - p.y), 0.62) * smoothstep(0.0, 0.2, p.y + 0.05); float d = abs(p.x) / max(w, 1e-3);
        float body = smoothstep(1.0, 0.25, d) * smoothstep(0.0, 0.08, p.y), core = smoothstep(0.65, 0.0, d) * smoothstep(0.72, 0.1, p.y);
        vec3 c = mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.62, 0.2), body) * 1.9 + vec3(1.0, 0.8, 0.42) * core * 2.0; gl_FragColor = vec4(c, body * uPower); }` });
}
let haloMap;
export function halo(size, opacity, color = '#ff9a3f') {
  haloMap ??= createRadialGradientTexture({ resolution: 256, color: '#ffffff' });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.userData.opacity = opacity; return s;
}

// The lamp's own light sits centimetres from its glass and roof, which would burn far past white and flood the bloom.
function capped(material, r, g, b) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey?.() ?? '';
  material.onBeforeCompile = (s, renderer) => { before?.call(material, s, renderer); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = min(outgoingLight, vec3(${r}, ${g}, ${b}));\n#include <opaque_fragment>`); };
  material.customProgramCacheKey = () => `${key}|capped-${r}-${g}-${b}`; return material;
}

export function createLamps(scene, game) {
  const iron = capped(enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 }), { clear: 'near' }), '0.85', '0.42', '0.16'), IRON = '#474269', BRASS = '#d0a054';
  const k = new Kit(12);
  k.lathe([[0.46, 0], [0.46, 0.12], [0.34, 0.2], [0.3, 0.55], [0.36, 0.62], [0.2, 0.78], [0.12, 1.1], [0.1, 3.0], [0.16, 3.06], [0.1, 3.14], [0.08, 3.4], [0.2, 3.52], [0.3, 3.6], [0, 3.6]], IRON, [0, 0, 0], 12, { flat: true });
  k.cyl(0.028, 0.028, 1.0, IRON, [0, 2.86, 0], [0, 0, Math.PI / 2], 6).ball(0.05, BRASS, [0.5, 2.86, 0]).ball(0.05, BRASS, [-0.5, 2.86, 0]).add(new THREE.TorusGeometry(0.135, 0.03, 6, 14), BRASS, [0, 1.12, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.cyl(0.024, 0.024, 0.8, IRON, [Math.cos(a) * 0.345, 3.99, Math.sin(a) * 0.345], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12], 5); }
  k.add(new THREE.CylinderGeometry(0.2, 0.62, 0.3, 4), IRON, [0, 4.52, 0], [0, Math.PI / 4, 0], 1, { flat: true }).add(new THREE.CylinderGeometry(0.1, 0.24, 0.2, 4), IRON, [0, 4.76, 0], [0, Math.PI / 4, 0], 1, { flat: true }).ball(0.075, BRASS, [0, 4.93, 0]).add(new THREE.CylinderGeometry(0.44, 0.34, 0.07, 4), BRASS, [0, 3.62, 0], [0, Math.PI / 4, 0], 1, { flat: true });
  const post = k.geometry(), glassGeo = new THREE.CylinderGeometry(0.5, 0.42, 0.72, 4, 1, true).rotateY(Math.PI / 4);
  const all = [...LAMPS, BEACON].map((l, i) => {
    const g = new THREE.Group(), isBeacon = i === 5; g.position.set(l.x, l.y - 0.04, l.z);
    let glass = null;
    if (!isBeacon) {
      const m = new THREE.Mesh(post, iron); m.castShadow = true; m.rotation.y = i * 0.9; g.add(m);
      glass = new THREE.Mesh(glassGeo, capped(new THREE.MeshStandardMaterial({ color: '#8f9ad0', emissive: '#ff9a3c', emissiveIntensity: 0, transparent: true, opacity: 0.34, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false }), '2.6', '1.9', '1.05')); glass.position.y = 3.99; glass.rotation.y = m.rotation.y; g.add(glass);
    }
    const y = isBeacon ? BEACON.height + 2 : 4.0, flame = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.82).translate(0, 0.2, 0), flameMaterial(i * 3.7)); flame.position.y = y - 0.12; flame.visible = false; if (!isBeacon) g.add(flame);
    const h = halo(isBeacon ? 22 : 5.4, isBeacon ? 0.6 : 0.3), core = halo(isBeacon ? 7 : 1.5, isBeacon ? 0.6 : 0.4, '#ffc986'); h.position.y = core.position.y = y; g.add(h, core);
    const light = new THREE.PointLight('#ffa050', 0, isBeacon ? 90 : 25, 1.7); light.position.y = isBeacon ? y - 6 : 3.7; g.add(light); scene.add(g);
    return { l, flame, glass, h, core, light, age: -1, power: 0, isBeacon, top: new THREE.Vector3(l.x, l.y + y, l.z) };
  });
  return {
    all, powerOf: (isle) => { const i = LAMPS.findIndex((l) => l.isle === isle); return i < 0 ? (all[5].age >= 0 ? 1 : 0) : Math.max(all[i].age > 0.25 ? 1 : 0, all[5].age > 2 ? 1 : 0); },
    update(dt, time, camera) {
      all.forEach((a, i) => {
        const lit = a.isBeacon ? game.beacon.burning : game.lamps[i].lit; a.age = lit ? (a.age < 0 ? 0 : a.age + dt) : -1;
        const t = Math.max(0, a.age), flicker = 1 + 0.07 * Math.sin(time * 11 + i * 2) + 0.05 * Math.sin(time * 17.3 + i), swell = lit ? Math.min(1, t * 5) * (1 + 0.8 * Math.exp(-t * 3.2)) : 0; a.power = swell * flicker;
        a.flame.visible = lit; a.flame.scale.setScalar(0.9 + 0.5 * Math.exp(-t * 3)); if (a.glass) a.glass.material.emissiveIntensity = a.power * 0.55;
        const far = camera.position.distanceTo(a.top); if (!a.isBeacon) { a.h.scale.setScalar(5.4 * (1 + far * 0.022)); a.core.scale.setScalar(1.5 * (1 + far * 0.03)); } // lit lamps stay visible as stars from islands away
        const clear = a.isBeacon ? 1 : THREE.MathUtils.smoothstep(camera.position.distanceTo(a.top), 1.5, 8); a.h.material.opacity = a.h.userData.opacity * Math.min(1.5, a.power) * clear * (1 + Math.min(1.6, far * 0.012)); a.core.material.opacity = a.core.userData.opacity * Math.min(1.3, a.power) * clear; a.h.visible = a.core.visible = lit;
        // The view can pass right by a lit lamp: its glass and flame thin out up close, so it never whites out the frame.
        const near = a.isBeacon ? 1 : THREE.MathUtils.smoothstep(far, 0.7, 2.0); a.flame.material.uniforms.uPower.value = near; if (a.glass) { a.glass.material.emissiveIntensity *= near; a.glass.material.opacity = 0.34 * near; }
        a.light.intensity = a.power * (a.isBeacon ? 260 : 36);
        const reach = a.isBeacon ? 420 : a.l.radius, span = a.isBeacon ? 6.5 : 2.0, k = Math.min(1, t / span); // a wave of colour runs out from the post
        shared.uLamps.value[i].w = lit ? Math.max(0.01, reach * (a.isBeacon ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 2.4))) : 0; shared.uRing.value[i] = lit ? Math.pow(1 - k, 1.2) * Math.min(1, t * 4) : 0;
      });
    },
  };
}
