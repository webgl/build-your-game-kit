// The five sea lanterns: tall living flowers, shut tight in the dark. Lit, they open round a glowing pearl and their light runs out across the reef.
import * as THREE from 'three';
import { createRadialGradientTexture } from '../vendor/a3game/engine/visual-kit.js';
import { BEACON, LAMPS } from '../mechanics/layout.js';
import { enchant, lampColor, shared } from './light.js';
import { Kit, sheet, taper } from './kit.js';

let haloMap;
export function halo(size, opacity, color = '#7fffe8') {
  haloMap ??= createRadialGradientTexture({ resolution: 256, color: '#ffffff' });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.userData.opacity = opacity; return s;
}
/** A soft ball of living light: white in the middle, coloured at the edge, always facing the lens. */
export function pearlMaterial(color, seed = 0) {
  return new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, uPower: { value: 1 }, uColor: { value: new THREE.Color(color) }, uSeed: { value: seed }, uFade: { value: 1 } },
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uPower, uSeed, uFade; uniform vec3 uColor; varying vec3 vN, vV, vP; void main(){ float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), sw = 0.5 + 0.5 * sin(vP.y * 7.0 + sin(vP.x * 5.0 + uTime * 0.8 + uSeed) * 1.6 + uTime * 0.5);
      vec3 on = mix(uColor * 1.25, vec3(1.0) * 1.7 + uColor * 0.5, pow(f, 1.8)) * (0.86 + 0.2 * sw), off = mix(uColor * 0.32, vec3(0.05, 0.1, 0.17), f) + pow(f, 30.0) * 0.4; gl_FragColor = vec4(mix(off, on, uPower), uFade); }` });
}

const PETALS = 9, INNER = 6;
function petalGeometry(len, wide, bulge) {
  const base = new THREE.Color('#3a1f66'), tip = new THREE.Color('#ffffff');
  return sheet((s, v) => { const t = v * 2 - 1, w = wide * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.1 + 0.88 * s)), 0.75); return [t * w, s * len, bulge * Math.sin(Math.PI * Math.min(1, s * 0.93)) - 0.16 * t * t * w * 2.2 + 0.05 * Math.sin(s * 9) * t * t - 0.16 * s * s]; }, 14, 8,
    (s, v) => { const t = Math.abs(v * 2 - 1), vein = 0.5 + 0.5 * Math.cos(t * 16 + s * 3); return base.clone().lerp(tip, Math.min(1, 0.1 + 0.6 * s * s + 0.2 * vein * (1 - s) + 0.3 * Math.pow(t, 6))); });
}

export function createLamps(scene, game) {
  const stalkMat = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), { clear: true, glow: 0.22 });
  const k = new Kit(12), up = (t) => [0.16 * Math.sin(t * 3.14) * (1 - t), t * 2.95, 0.1 * Math.sin(t * 6.28) * (1 - t)];
  k.add(taper([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(up), (t) => 0.3 - 0.17 * Math.min(1, t * 1.7) + 0.11 * Math.pow(t, 5), 30, 14), '#7d5aa8', undefined, undefined, 1, { shade: 0.45 });
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9, c = Math.cos(a), s = Math.sin(a), r = 0.5 + 0.12 * (i % 3); k.add(taper([[c * 0.12, 0.62, s * 0.12], [c * 0.32, 0.22, s * 0.32], [c * r, 0.02, s * r]], (t) => 0.1 - 0.065 * t, 7, 6), '#5d4090', undefined, undefined, 1, { shade: 0.3 }); }
  for (let i = 0; i < 15; i++) { const t = 0.12 + i * 0.055, p = up(t), a = i * 2.4, r = 0.3 - 0.17 * Math.min(1, t * 1.7); k.ball(0.05 - 0.0015 * i, '#ffd9f4', [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r], 1, 1); }
  k.lathe([[0.1, 2.8], [0.3, 2.96], [0.46, 3.18], [0.42, 3.22], [0.2, 3.06], [0, 3.04]], '#8f62bd', [0, 0, 0], 18);
  for (let i = 0; i < 9; i++) { const a = (i + 0.5) * Math.PI * 2 / 9, c = Math.cos(a), s = Math.sin(a); k.add(taper([[c * 0.34, 3.04, s * 0.34], [c * 0.62, 3.0, s * 0.62], [c * 0.78, 2.76, s * 0.78]], (t) => 0.07 - 0.055 * t, 5, 5), '#6c49a0'); }
  const stalk = k.geometry(), outerGeo = petalGeometry(1.75, 0.43, 0.42), innerGeo = petalGeometry(1.25, 0.34, 0.32);
  const stamen = new Kit(13); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.5 + 0.12 * (i % 3), h = 0.82 + 0.12 * (i % 4), c = Math.cos(a), s = Math.sin(a); stamen.add(taper([[c * 0.2, 0, s * 0.2], [c * q * 0.8, h * 0.55, s * q * 0.8], [c * q * 1.25, h, s * q * 1.25]], () => 0.011, 6, 4), '#cfcfcf').ball(0.045, '#ffffff', [c * q * 1.26, h + 0.02, s * q * 1.26], 1, 1); }
  const stamenGeo = stamen.geometry(), petalMat = (tint) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, color: tint.clone().lerp(new THREE.Color('#ffffff'), 0.1), emissive: tint, emissiveIntensity: 0.05 });
  // Light from inside: each petal shines most where it is thinnest, near its tip and edges.
  const inner = (m, uOpen) => { m.onBeforeCompile = (s) => { s.uniforms.uOpen = uOpen; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOpen;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= 0.25 + 1.5 * vColor.g; totalEmissiveRadiance += emissive * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0) * (0.12 + 0.5 * uOpen);').replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.15));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'sea-petal'; return m; };

  const all = [...LAMPS, BEACON].map((l, i) => {
    const g = new THREE.Group(), isBeacon = i === 5, tint = lampColor(i), uOpen = { value: 0 }; g.position.set(l.x, l.y - 0.04, l.z);
    const y = isBeacon ? BEACON.height + 2 : 3.95, petals = []; let pearl = null, mat = null, crown = null, threads = null;
    if (!isBeacon) {
      const m = new THREE.Mesh(stalk, stalkMat); m.castShadow = true; m.rotation.y = i * 1.3; g.add(m); mat = inner(petalMat(tint), uOpen);
      crown = new THREE.Group(); crown.position.y = 3.1; crown.rotation.y = i * 1.3; g.add(crown);
      for (const [n, geo, r, off] of [[PETALS, outerGeo, 0.3, 0], [INNER, innerGeo, 0.2, 0.3]]) for (let q = 0; q < n; q++) { const turn = new THREE.Group(), p = new THREE.Mesh(geo, mat); turn.rotation.y = q * Math.PI * 2 / n + off; p.position.z = r; p.castShadow = true; turn.add(p); crown.add(turn); petals.push({ p, inner: geo === innerGeo, q }); }
      pearl = new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 20), pearlMaterial(tint, i * 2.1)); pearl.position.y = 0.72; crown.add(pearl);
      threads = new THREE.Mesh(stamenGeo, mat); threads.position.y = 0.05; crown.add(threads);
    }
    const h = halo(isBeacon ? 26 : 7.5, isBeacon ? 0.3 : 0.26, tint), core = halo(isBeacon ? 8 : 2.6, isBeacon ? 0.42 : 0.28, tint.clone().lerp(new THREE.Color('#ffffff'), 0.5)); h.position.y = core.position.y = y; g.add(h, core);
    const light = new THREE.PointLight(tint.clone().lerp(new THREE.Color('#ffffff'), 0.6), 0, isBeacon ? 95 : 27, 1.6); light.position.y = isBeacon ? y - 5 : 4.7; g.add(light); scene.add(g);
    return { l, tint, petals, pearl, mat, crown, threads, uOpen, h, core, light, age: -1, power: 0, open: 0, ov: 0, isBeacon, top: new THREE.Vector3(l.x, l.y + y, l.z) };
  });
  return {
    all, powerOf: (isle) => { const i = LAMPS.findIndex((l) => l.isle === isle); return i < 0 ? (all[5].age >= 0 ? 1 : 0) : Math.max(all[i].age > 0.25 ? 1 : 0, all[5].age > 2 ? 1 : 0); },
    update(dt, time, camera) {
      all.forEach((a, i) => {
        const lit = a.isBeacon ? game.beacon.burning : game.lamps[i].lit, waking = !a.isBeacon && game.mode === 'lighting' && game.target === i && !lit; a.age = lit ? (a.age < 0 ? 0 : a.age + dt) : -1;
        const t = Math.max(0, a.age), breath = 1 + 0.06 * Math.sin(time * 1.3 + i * 2), swell = lit ? Math.min(1, t * 2.6) * (1 + 0.45 * Math.exp(-t * 1.9)) : 0; a.power = swell * breath;
        const far = camera.position.distanceTo(a.top), near = a.isBeacon ? 1 : THREE.MathUtils.smoothstep(far, 2.6, 6.0); // the view swings right past an open lantern: the flower fades as the lens comes close
        if (!a.isBeacon) {
          // A soft spring opens the flower, a touch too far, then it settles and breathes.
          for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = Math.min(left, 1 / 120), goal = lit ? 1 : waking ? 0.1 : 0; a.ov += ((goal - a.open) * 34 - a.ov * 7.2) * h; a.open += a.ov * h; }
          const o = a.open, sway = Math.sin(time * 0.9 + i); a.uOpen.value = Math.min(1.4, a.power);
          a.crown.rotation.x = 0.05 * sway; a.crown.rotation.z = 0.05 * Math.cos(time * 0.7 + i); a.crown.scale.setScalar(1 + 0.012 * Math.sin(time * 1.4 + i * 3) + 0.05 * o);
          for (const { p, inner, q } of a.petals) { const idle = 0.02 * Math.sin(time * 1.2 + q * 1.1 + i); p.rotation.x = (inner ? -0.02 : -0.05) + idle + o * (inner ? 0.8 : 1.4 + 0.12 * (q % 2)) ; p.scale.set(0.86 + 0.2 * o, 1, 1); }
          a.threads.scale.set(0.45 + 0.75 * o, 0.7 + 0.42 * o, 0.45 + 0.75 * o); a.threads.visible = o > 0.05; a.pearl.scale.setScalar(0.62 + 0.42 * Math.min(1.15, o)); a.pearl.position.y = 0.62 + 0.14 * o; a.pearl.material.uniforms.uPower.value = Math.min(1, a.power) + (waking ? 0.25 : 0);
          a.mat.opacity = a.pearl.material.uniforms.uFade.value = near; a.mat.transparent = a.pearl.material.transparent = near < 0.999; a.crown.visible = near > 0.004;
          a.mat.emissiveIntensity = 0.055 + 0.03 * Math.sin(time * 1.1 + i * 1.7) + a.power * 0.3; // even shut, each bud glows a little, so the next one can be found
          a.h.scale.setScalar(7.5 * (1 + far * 0.02)); a.core.scale.setScalar(2.6 * (1 + far * 0.026)); // lit lanterns stay visible from reefs away
        }
        const clear = a.isBeacon ? 1 : THREE.MathUtils.smoothstep(far, 3, 8.5); a.h.material.opacity = a.h.userData.opacity * Math.min(1.35, a.power) * clear * (1 + Math.min(1.2, far * 0.01)); a.core.material.opacity = a.core.userData.opacity * Math.min(1.2, a.power) * clear; a.h.visible = a.core.visible = lit;
        a.light.intensity = a.power * (a.isBeacon ? 42 : 17);
        const reach = a.isBeacon ? 420 : a.l.radius, span = a.isBeacon ? 6.5 : 2.4, k = Math.min(1, t / span); // a wave of colour runs out from the stalk
        shared.uLamps.value[i].w = lit ? Math.max(0.01, reach * (a.isBeacon ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 2.2))) : 0; shared.uRing.value[i] = lit ? Math.pow(1 - k, 1.1) * Math.min(1, t * 3) : 0;
      });
    },
  };
}
