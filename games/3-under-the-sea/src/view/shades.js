// The eels. Each one winds about inside the circle the rules guard, rears up when a diver comes near, and bolts off the reef when its lantern opens.
import * as THREE from 'three';
import { createContactShadow } from '../vendor/a3game/engine/visual-kit.js';
import { groundAt, isleById } from '../mechanics/layout.js';
import { NOISE, SEA, shared, v3 } from './light.js';
import { halo } from './lamps.js';

const N = 54, M = 12, TAU = Math.PI * 2, smooth = THREE.MathUtils.smoothstep;
const thick = (u) => 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.62)), 0.7) * (u > 0.9 ? 1 - (u - 0.9) * 1.6 : 1); // u: 0 tail tip, 1 neck

export function createShades(scene, game) {
  const bodyMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { uTime: shared.uTime, uPlayer: shared.uPlayer },
    vertexShader: 'attribute vec3 skin; varying vec3 vN, vV, vS, vW; void main(){ vS = skin; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vN = normalize(mat3(viewMatrix) * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime; uniform vec3 uPlayer; varying vec3 vN, vV, vS, vW; ${NOISE}
      void main(){ vec3 n = normalize(vN), e = normalize(vV); if (!gl_FrontFacing) n = -n; float f = pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 2.4), along = vS.x, round = vS.y, fin = step(1.5, vS.z), gone = fract(vS.z); // skin: length, angle, part + fade
        float belly = smoothstep(0.25, 0.95, -cos(round)), spots = smoothstep(0.60, 0.68, vnoise(vec2(along * 46.0, round * 2.1 + 3.0))), line = smoothstep(0.11, 0.03, abs(abs(round - 3.14159) - 1.75)) * smoothstep(0.35, 0.6, fract(along * 26.0));
        vec3 c = mix(vec3(0.006, 0.012, 0.022), vec3(0.030, 0.060, 0.075), spots); c = mix(c, vec3(0.12, 0.13, 0.10), belly * 0.5) * (0.55 + 0.75 * clamp((mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)).y * n.y + 0.3, 0.0, 1.0)); c += ${v3(SEA.teal)} * f * 0.42 * (1.0 - fin); c += max(0.0, (mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)).y * n.y) * vec3(0.01, 0.05, 0.06);
        float run = 0.55 + 0.45 * sin(along * 30.0 - uTime * 2.6); c += vec3(1.0, 0.16, 0.10) * line * run * 1.7; vec3 fc = mix(vec3(0.02, 0.05, 0.09), vec3(1.5, 0.16, 0.10) * (0.35 + 0.65 * run), smoothstep(0.72, 1.0, vS.y)); c = mix(c, fc, fin);
        c += vec3(0.5, 1.0, 0.9) * exp(-dot(vW - uPlayer - vec3(0.0, 1.2, 0.0), vW - uPlayer - vec3(0.0, 1.2, 0.0)) * 0.22) * 0.05 * (1.0 - fin); float a = (1.0 - gone) * mix(1.0, 0.82, fin) * smoothstep(0.8, 2.2, length(vV)); gl_FragColor = vec4(c, a); }` });
  const make = (s, i) => {
    const g = new THREE.Group(), geo = new THREE.BufferGeometry(), count = (N + 1) * (M + 1) + (N + 1) * 2, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), skin = new Float32Array(count * 3), index = [];
    for (let a = 0; a < N; a++) for (let b = 0; b < M; b++) { const p = a * (M + 1) + b, q = p + M + 1; index.push(p, q, p + 1, q, q + 1, p + 1); } const o = (N + 1) * (M + 1); for (let a = 0; a < N; a++) { const p = o + a * 2; index.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('skin', new THREE.BufferAttribute(skin, 3)); geo.setIndex(index); const body = new THREE.Mesh(geo, bodyMat); body.frustumCulled = false; scene.add(body);
    // Head: a long moray skull with a hinged jaw, needle teeth and lit eyes. Forward is -Z.
    const skull = (flat, len, wide, tall) => { const h = new THREE.SphereGeometry(1, 22, 16), p = h.attributes.position; for (let j = 0; j < p.count; j++) { const z = p.getZ(j), front = Math.max(0, -z), y = p.getY(j); p.setXYZ(j, p.getX(j) * wide * (1 - 0.5 * front * front), (flat * y > 0 ? y * 0.16 : y) * tall * (1 - 0.42 * front) + (flat > 0 ? 0 : 0.05 * Math.max(0, 0.5 - front)), z * len); } h.computeVertexNormals(); const n = h.attributes.position.count, sk = new Float32Array(n * 3); for (let j = 0; j < n; j++) sk.set([0.98, flat < 0 ? 0.5 : 2.6, 0], j * 3); h.setAttribute('skin', new THREE.BufferAttribute(sk, 3)); return h; };
    const headMat = bodyMat.clone(); headMat.uniforms = { ...bodyMat.uniforms }; const top = new THREE.Mesh(skull(-1, 0.62, 0.29, 0.31), headMat), jaw = new THREE.Group(), low = new THREE.Mesh(skull(1, 0.55, 0.24, 0.17), headMat); jaw.position.set(0, -0.03, 0.16); low.position.set(0, 0, -0.16); jaw.add(low); g.add(top, jaw);
    const gum = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.07, 0.09), transparent: true })); gum.scale.set(0.95, 0.35, 2.1); gum.position.set(0, -0.045, -0.04); g.add(gum);
    const tooth = new THREE.ConeGeometry(0.021, 0.13, 5), ivory = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 1.0, 0.92), transparent: true }); for (let j = 0; j < 7; j++) for (const e of [-1, 1]) { const z = -0.55 + j * 0.095, x = e * 0.27 * Math.sqrt(Math.max(0.04, 1 - (z / 0.62) ** 2)) * (1 - 0.5 * (z / 0.62) ** 2), a = new THREE.Mesh(tooth, ivory), b = new THREE.Mesh(tooth, ivory); a.position.set(x * 0.92, -0.085, z); a.rotation.x = Math.PI; b.position.set(x * 0.78, 0.055, z - 0.12); a.scale.setScalar(1.15 - j * 0.08); b.scale.setScalar(1 - j * 0.09); g.add(a); jaw.add(b); }
    const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.35), fog: false, transparent: true }), slit = new THREE.MeshBasicMaterial({ color: '#0a0206', transparent: true }), eyes = [-1, 1].map((e) => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), eyeMat), pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), slit); eye.position.set(e * 0.2, 0.15, -0.26); pupil.scale.set(0.55, 1.6, 0.7); pupil.position.set(e * 0.052, 0.012, -0.05); eye.add(pupil); g.add(eye); return eye; });
    const glint = halo(0.95, 0.3, '#ffb347'); glint.position.set(0, 0.16, -0.36); g.add(glint); scene.add(g); const stain = createContactShadow({ radius: 1.5, opacity: 0.75, color: '#010816' }); stain.renderOrder = 1; scene.add(stain);
    return { g, geo, body, jaw, eyes, glint, stain, fade: [headMat, gum.material, ivory, eyeMat, slit], heads: [top, low], gone: s.alive ? 0 : 9, yaw: i, rear: 0, spin: i * 1.7, last: new THREE.Vector3(s.px, s.py, s.pz), away: 0, from: new THREE.Vector3(), flee: 0 };
  };
  const all = game.shadows.map(make), P = Array.from({ length: N + 1 }, () => new THREE.Vector3()), T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), n = new THREE.Vector3(), v = new THREE.Vector3();
  return { all, update(dt, pos, time, camera) {
    game.shadows.forEach((s, i) => {
      const o = all[i], dead = !s.alive; if (dead && o.gone === 0) { const is = isleById[s.isle]; o.from.set(s.px, s.py, s.pz); o.away = Math.atan2(s.px - pos.x + (s.px - is.x) * 0.8, s.pz - pos.z + (s.pz - is.z) * 0.8); } o.gone = dead ? o.gone + dt : 0;
      const on = o.gone < 1.7; o.g.visible = o.body.visible = on; if (!on) { o.stain.visible = false; return; }
      const cx = dead ? o.from.x : s.px, cy = dead ? o.from.y : s.py, cz = dead ? o.from.z : s.pz, dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz), near = 1 - Math.min(1, Math.max(0, (d - 2.2) / 5.5));
      const want = Math.atan2(-dx, -dz); o.yaw += Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw)) * (1 - Math.exp(-3.2 * dt)); o.rear += (near - o.rear) * (1 - Math.exp(-3 * dt)); const speed = dt ? Math.min(6, v.set(s.px, 0, s.pz).distanceTo(U.copy(o.last).setY(0)) / dt) : 0; o.last.set(s.px, s.py, s.pz); o.spin += dt * (0.8 + speed * 0.5);
      // The tail winds along the ground inside the guarded circle; the front half rises from its middle and weaves.
      const k = dead ? smooth(o.gone, 0, 0.5) : 0, run = dead ? 9.5 * Math.pow(o.gone, 1.55) : 0, ax = Math.sin(o.away), az = Math.cos(o.away), fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw), lift = 1.15 + 0.6 * o.rear, floor = cy - 0.35;
      for (let j = 0; j <= N; j++) {
        const u = j / N, q = Math.min(1, u / 0.6), h = Math.max(0, (u - 0.5) / 0.5), up = h * h * (3 - 2 * h), side = Math.sin(u * 10.5 - o.spin * 2.2) * (0.62 - 0.12 * u) * (1 - up) + Math.sin(time * 1.5 - u * 5.0 + i) * 0.16 * up, along = -1.22 + 1.5 * q - 0.34 * Math.sin(h * Math.PI) + 0.34 * smooth(u, 0.78, 1);
        P[j].set(cx + fx * along - fz * side, floor + 0.3 + 0.1 * Math.sin(u * 7 - time * 2) * (1 - up) + q * 0.1 + up * lift - 0.1 * smooth(u, 0.9, 1), cz + fz * along + fx * side);
        if (k > 0) { const back = (1 - u) * 5.2, w = Math.sin(u * 9 + time * 11) * 0.42 * (1.15 - u); v.set(cx + ax * (run - back + 1) + az * w, floor + 1.15 + 0.4 * Math.sin(o.gone * 2) - 0.16 * run * k + back * 0.02, cz + az * (run - back + 1) - ax * w); P[j].lerp(v, k * Math.min(1, 0.35 + u) ** (1 - k)); }
      }
      const pa = o.geo.attributes.position.array, na = o.geo.attributes.normal.array, sa = o.geo.attributes.skin.array, off = (N + 1) * (M + 1), fade = Math.min(0.99, smooth(o.gone, 0.7, 1.65));
      for (let j = 0; j <= N; j++) {
        const u = j / N; T.copy(P[Math.min(N, j + 1)]).sub(P[Math.max(0, j - 1)]).normalize(); S.set(-T.z, 0, T.x); if (S.lengthSq() < 1e-4) S.set(-fz, 0, fx); S.normalize(); U.crossVectors(S, T).normalize(); if (U.y < 0 && Math.abs(T.y) < 0.8) { U.negate(); S.negate(); } const r = thick(u) * (1 + 0.05 * Math.sin(time * 2 + u * 9)) + 0.012;
        for (let b = 0; b <= M; b++) { const a = (b / M) * TAU, q = (j * (M + 1) + b) * 3; n.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(S, Math.sin(a) * 0.82); pa[q] = P[j].x + n.x * r; pa[q + 1] = P[j].y + n.y * r; pa[q + 2] = P[j].z + n.z * r; na[q] = n.x; na[q + 1] = n.y; na[q + 2] = n.z; sa[q] = u; sa[q + 1] = a; sa[q + 2] = fade; }
        const q = (off + j * 2) * 3, hgt = r * 0.7 + 0.15 * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.93)) * (0.35 + 0.65 * smooth(u, 0.2, 0.62)) * (0.85 + 0.15 * Math.sin(u * 60)); n.copy(U).addScaledVector(S, 0.35 * Math.sin(u * 22 - time * 5)); for (const [e, w] of [[0, r * 0.7], [3, r * 0.6 + hgt]]) { pa[q + e] = P[j].x + n.x * w; pa[q + e + 1] = P[j].y + n.y * w; pa[q + e + 2] = P[j].z + n.z * w; na[q + e] = S.x; na[q + e + 1] = S.y; na[q + e + 2] = S.z; sa[q + e] = u; sa[q + e + 1] = e ? 1 : 0; sa[q + e + 2] = 2 + fade; }
      }
      for (const a of Object.values(o.geo.attributes)) a.needsUpdate = true;
      T.copy(P[N]).sub(P[N - 3]).normalize(); const hy = dead ? Math.atan2(-T.x, -T.z) : o.yaw + 0.16 * Math.sin(time * 1.5 + i), open = dead ? 0.12 : 0.1 + 0.5 * o.rear + 0.09 * Math.sin(time * 2.1 + i * 2); o.g.position.copy(P[N]); o.g.rotation.set(dead ? 0 : -0.1 - 0.18 * o.rear + (pos.y + 0.9 - P[N].y) * 0.12, hy, 0, 'YXZ'); o.g.scale.setScalar(1.12 + 0.14 * o.rear); o.jaw.rotation.x = -open;
      const blink = Math.sin(time * 0.9 + i * 2.7) > 0.988 ? 0.12 : 1; for (const e of o.eyes) e.scale.set(1, (1 + o.rear * 0.2) * blink, 1); const close = THREE.MathUtils.smoothstep(camera.position.distanceTo(o.g.position), 3.5, 8); o.fade[3].color.setRGB(2.4, 1.5, 0.35).multiplyScalar(0.38 + 0.62 * close); // dimmer near the lens, so nothing pops as it leaves the frame
      o.glint.material.opacity = 0.3 * close * (1 - fade) * (0.7 + 0.5 * o.rear); for (const m of o.fade.slice(1)) m.opacity = 1 - fade;
      for (const h of o.heads) { const sk = h.geometry.attributes.skin; if (sk.array[2] !== fade) { for (let j = 0; j < sk.count; j++) sk.array[j * 3 + 2] = fade; sk.needsUpdate = true; } }
      const g = dead ? null : groundAt(s.px, s.pz); o.stain.visible = !!g; if (g) { o.stain.position.set(s.px, g.y + 0.06, s.pz); o.stain.material.opacity = 0.75; }
    });
  } };
}
