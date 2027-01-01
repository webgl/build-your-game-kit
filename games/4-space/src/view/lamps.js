// The five solar beacons: a folded bud of gold foil on a mast that opens like a flower, lights a small sun and wakes the asteroid.
import * as THREE from 'three';
import { BEACON, LAMPS } from '../mechanics/layout.js';
import { INK, NOISE, enchant, shared } from './light.js';
import { Kit } from './kit.js';
import { halo } from './glow.js';

const PETALS = 9, HINGE = 0.27, L1 = 1.0, L2 = 0.86, HUB = 3.42, CORE = 4.0;
/** One panel of a petal, hinged at y = 0 and lying along +Y: black cells between gold lines on the inside, gold foil on the back. */
function panel(w0, w1, len, rows) {
  const face = new Kit(20), lines = new Kit(21), quad = (y0, y1, z, inset) => { const a = w0 + (w1 - w0) * (y0 / len), b = w0 + (w1 - w0) * (y1 / len), g = new THREE.BufferGeometry(), s = z > 0 ? 1 : -1, v = [[-a / 2 + inset, y0], [a / 2 - inset, y0], [b / 2 - inset, y1], [-b / 2 + inset, y1]], idx = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => [v[i][0], v[i][1], z]), 3)); g.computeVertexNormals(); return g; };
  face.add(quad(0, len, 0.012, 0), INK.gold).add(quad(0, len, -0.012, 0), '#1d1a1c');
  for (let i = 0; i <= rows; i++) { const y = len * i / rows, w = w0 + (w1 - w0) * (i / rows); lines.add(new THREE.BoxGeometry(w, 0.022, 0.034), '#ffffff', [0, y, 0]); }
  for (const f of [-0.5, -0.17, 0.17, 0.5]) { const x0 = f * w0, x1 = f * w1, l = Math.hypot(len, x1 - x0); lines.add(new THREE.BoxGeometry(Math.abs(f) > 0.4 ? 0.036 : 0.016, l, 0.036), '#ffffff', [(x0 + x1) / 2, len / 2, 0], [0, 0, -Math.atan2(x1 - x0, len)]); }
  return { face: face.geometry(), lines: lines.geometry() };
}
function sun(seed) { // a ball of boiling light
  return new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, uPower: { value: 0 }, uSeed: { value: seed } },
    vertexShader: 'varying vec3 vP, vN, vV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uPower, uSeed; varying vec3 vP, vN, vV; ${NOISE}
      void main(){ float n = fbm3(vP * 7.0 + vec3(uSeed, uTime * 0.7, 0.0)), f = max(0.0, dot(normalize(vN), normalize(vV))); vec3 hot = mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.88, 0.55), smoothstep(0.25, 0.7, n + f * 0.35)) * (0.72 + 0.62 * f);
        gl_FragColor = vec4(mix(vec3(0.05, 0.035, 0.02) + vec3(0.5, 0.26, 0.05) * pow(1.0 - f, 3.0), hot, uPower), 1.0); }` });
}

export function createLamps(scene, game) {
  const metal = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 }), { clear: 'near' }), foil = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide }), { clear: 'near', cold: 0.35 });
  const k = new Kit(12); k.cyl(0.4, 0.46, 0.2, INK.dark, [0, 0.08, 0], undefined, 9, { flat: true }).cyl(0.41, 0.41, 0.06, INK.yellow, [0, 0.2, 0], undefined, 9);
  k.cyl(0.085, 0.13, 3.0, INK.hull, [0, 1.75, 0], undefined, 12).cyl(0.15, 0.15, 0.32, INK.yellow, [0, 1.2, 0], undefined, 14).cyl(0.152, 0.152, 0.07, INK.black, [0, 1.2, 0], undefined, 14).cyl(0.27, 0.11, 0.36, INK.dark, [0, 3.2, 0], undefined, 18).cyl(0.3, 0.3, 0.08, INK.gold, [0, HUB - 0.03, 0], undefined, 18).cyl(0.045, 0.09, 0.4, INK.panel, [0, 3.58, 0], undefined, 10);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; k.rod([Math.sin(a) * 0.36, 0.2, Math.cos(a) * 0.36], [Math.sin(a) * 0.1, 0.92, Math.cos(a) * 0.1], 0.028, INK.panel); }
  const mast = k.geometry(), inner = panel(0.2, 0.86, L1, 4), outer = panel(0.86, 0.34, L2, 4);
  const spin = new THREE.Matrix4(), hinge = new THREE.Matrix4(), bend = new THREE.Matrix4(), fan = new THREE.Matrix4(), m = new THREE.Matrix4();
  const all = [...LAMPS, BEACON].map((l, i) => {
    const g = new THREE.Group(), isBeacon = i === 5; g.position.set(l.x, l.y - 0.04, l.z); scene.add(g);
    if (isBeacon) return { l, isBeacon, age: -1, power: 0, top: new THREE.Vector3(l.x, l.y + BEACON.height, l.z) };
    const post = new THREE.Mesh(mast, metal); post.castShadow = post.receiveShadow = true; g.add(post);
    const wire = enchant(new THREE.MeshStandardMaterial({ color: '#d8b463', emissive: '#ffcf52', emissiveIntensity: 0, roughness: 0.4, metalness: 0.4 }), { clear: 'near', cold: 0 });
    const parts = [[inner.face, foil, 0], [inner.lines, wire, 0], [outer.face, foil, 1], [outer.lines, wire, 1]].map(([geo, mat, tip]) => { const q = new THREE.InstancedMesh(geo, mat, PETALS); q.castShadow = true; q.frustumCulled = false; q.userData.tip = tip; g.add(q); return q; });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20), sun(i * 3.7)); ball.position.y = CORE; g.add(ball);
    const h = halo(4.2, 0.26, '#ffc24a'), core = halo(1.5, 0.4, '#fff0c4'); h.position.y = core.position.y = CORE; g.add(h, core);
    const light = new THREE.PointLight('#ffe6b8', 0, 26, 1.6); light.position.y = CORE + 0.25; g.add(light);
    return { l, g, parts, wire, ball, h, core, light, age: -1, power: 0, isBeacon, turn: i * 0.7, open: 0, vel: 0, drawn: -1, top: new THREE.Vector3(l.x, l.y + CORE, l.z) };
  });
  const lay = (a) => { // folded: petals stand up narrow around the core. open: a wide shallow flower, tips unfolding last
    const o1 = a.open, o2 = THREE.MathUtils.clamp(a.open * 1.5 - 0.5, 0, 1.2); if (Math.abs(o1 - a.drawn) < 1e-4) return; a.drawn = o1;
    const lean = THREE.MathUtils.lerp(0.16, 1.2, o1), curl = THREE.MathUtils.lerp(-0.62, 0.12, o2), wide = THREE.MathUtils.lerp(0.42, 0.94, THREE.MathUtils.clamp(o1, 0, 1));
    for (let i = 0; i < PETALS; i++) { spin.makeRotationY(a.turn + i / PETALS * Math.PI * 2 + (1 - Math.min(1, o1)) * 1.1); hinge.makeRotationX(lean).setPosition(0, HUB, HINGE * (0.75 + 0.25 * o1)); fan.makeScale(wide, 1, 1); bend.makeRotationX(curl).setPosition(0, L1, 0); for (const p of a.parts) { m.copy(spin).multiply(hinge); if (p.userData.tip) m.multiply(bend); p.setMatrixAt(i, m.multiply(fan)); } }
    for (const p of a.parts) p.instanceMatrix.needsUpdate = true;
  };
  return {
    all, powerOf: (isle) => { const i = LAMPS.findIndex((l) => l.isle === isle); return i < 0 ? (all[5].age >= 0 ? 1 : 0) : Math.max(all[i].age > 0.25 ? 1 : 0, all[5].age > 2 ? 1 : 0); },
    update(dt, time, camera) {
      const p = game.player;
      all.forEach((a, i) => {
        const lit = a.isBeacon ? game.beacon.burning : game.lamps[i].lit; a.age = lit ? (a.age < 0 ? 0 : a.age + dt) : -1; const t = Math.max(0, a.age);
        const reach = a.isBeacon ? 420 : a.l.radius, span = a.isBeacon ? 6.5 : 2.0, k = Math.min(1, t / span); // a wave of light runs out from the mast
        shared.uLamps.value[i].w = lit ? Math.max(0.01, reach * (a.isBeacon ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 2.4))) : 0; shared.uRing.value[i] = lit ? Math.pow(1 - k, 1.2) * Math.min(1, t * 4) : 0;
        if (a.isBeacon) return;
        // It stirs when the astronaut comes near, unfolds as the staff goes up, and is wide open just after it lights.
        const near = 1 - THREE.MathUtils.smoothstep(Math.hypot(p.x - a.l.x, p.z - a.l.z), 2.6, 7.5), waking = game.mode === 'lighting' && game.target === i, want = lit ? 1 : waking ? 0.2 + 0.75 * Math.min(1, game.modeTime / 0.55) : near * 0.14;
        for (let s = dt; s > 1e-6; s -= 1 / 120) { const h = Math.min(s, 1 / 120); a.vel += ((want - a.open) * (lit || waking ? 62 : 26) - a.vel * (lit || waking ? 8.6 : 9)) * h; a.open = Math.max(0, a.open + a.vel * h); } a.turn += dt * (lit ? 0.1 : 0); if (lit) a.drawn = -1; lay(a);
        const swell = lit ? THREE.MathUtils.smoothstep(t, 0, 0.35) * (1 + 0.55 * Math.exp(-t * 2.4)) : 0; a.power = swell * (1 + 0.02 * Math.sin(time * 5 + i));
        const far = camera.position.distanceTo(a.top), clear = THREE.MathUtils.smoothstep(far, 1.5, 8);
        a.ball.material.uniforms.uPower.value = Math.min(1, swell) * (0.62 + 0.38 * THREE.MathUtils.smoothstep(far, 2, 7)); a.ball.scale.setScalar(0.85 + 0.25 * Math.min(1, swell) + 0.02 * Math.sin(time * 2.2 + i)); a.wire.emissiveIntensity = a.power * 0.62;
        a.h.scale.setScalar(4.2 * (1 + far * 0.010)); a.core.scale.setScalar(1.5 * (1 + far * 0.032)); // lit beacons stay visible as stars from asteroids away
        a.h.material.opacity = a.h.userData.opacity * Math.min(1.4, a.power) * clear * (1 + Math.min(1.2, far * 0.01)); a.core.material.opacity = a.core.userData.opacity * Math.min(1.2, a.power) * clear; a.h.visible = a.core.visible = lit;
        a.light.intensity = a.power * 26;
      });
    },
  };
}
