// The drifting black holes. Each is a camera-facing card that bends its own rays round a dark centre, so the far side of the bright disc shows above and below it.
import * as THREE from 'three';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { groundAt } from '../mechanics/layout.js';
import { NOISE, shared } from './light.js';

const RS = 0.27, UP = 1.12, REACH = 7.4; // horizon radius in metres, height of the centre above the rules' own point, edge of the bent region in horizon radii
export function createShades(scene, game) {
  const card = new THREE.PlaneGeometry(2, 2), rand = createSeededRandom(4), M = 150, pos = new Float32Array(M * 3), seeds = new Float32Array(M * 4);
  for (let i = 0; i < M; i++) seeds.set([rand(), rand(), rand(), rand()], i * 4);
  const dust = new THREE.BufferGeometry(); dust.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dust.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const flat = new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2);
  const make = (s, i) => {
    const g = new THREE.Group(), uniforms = { uTime: shared.uTime, uGone: { value: 0 }, uSeed: { value: i * 5.3 }, uAt: { value: new THREE.Vector3() }, uTilt: { value: new THREE.Vector3(0, 1, 0) }, uPx: { value: 1 } };
    const hole = new THREE.Mesh(card, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
      vertexShader: `varying vec3 vW; void main(){ vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vW = c + (r * position.x + u * position.y) * ${(RS * REACH).toFixed(3)}; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      fragmentShader: `uniform float uTime, uGone, uSeed; uniform vec3 uAt, uTilt; varying vec3 vW; ${NOISE}
        vec4 disc(vec3 p, vec3 dir, vec3 side, vec3 fwd){ float r = length(p); vec2 q = vec2(dot(p, side), dot(p, fwd)); float a = atan(q.y, q.x), sw = a + 7.0 / sqrt(r) - uTime * 2.6 / sqrt(r) ;
          float n = vnoise(vec2(cos(sw) * 2.4 + uSeed, sin(sw) * 2.4 + r * 1.7)) * 0.6 + vnoise(vec2(cos(sw) * 5.0 - r * 2.3, sin(sw) * 5.0 + uSeed)) * 0.4; float edge = smoothstep(2.35, 3.0, r) * smoothstep(6.6, 3.6, r);
          float heat = pow(3.0 / r, 1.6); vec3 v = normalize(cross(uTilt, p)); float beam = 1.0 + 0.55 * dot(v, -dir); vec3 c = mix(vec3(0.95, 0.18, 0.05), vec3(1.0, 0.62, 0.20), smoothstep(0.2, 0.62, heat)); c = mix(c, vec3(1.0, 0.93, 0.76), smoothstep(0.6, 1.0, heat));
          return vec4(c * (0.35 + 1.5 * n) * (0.5 + 1.25 * heat) * beam * beam, edge * clamp(0.25 + n * 1.35, 0.0, 1.0)); }
        void main(){ float size = 1.0 - smoothstep(0.0, 1.0, uGone); if (size < 0.02) discard; float rs = ${RS.toFixed(3)} * size; vec3 ro = (cameraPosition - uAt) / rs, rd = normalize(vW - cameraPosition);
          float b = dot(ro, rd), c = dot(ro, ro) - ${(REACH * REACH).toFixed(2)}, h = b * b - c; if (h < 0.0) discard; float t0 = max(0.0, -b - sqrt(h)); vec3 p = ro + rd * t0, d = rd; vec3 side = normalize(cross(uTilt, vec3(0.13, 0.2, 1.0))), fwd = cross(side, uTilt);
          float L2 = dot(cross(p, d), cross(p, d)); vec3 col = vec3(0.0); float open = 1.0, eaten = 0.0, last = dot(p, uTilt), low = 99.0;
          for (int i = 0; i < 90; i++) { float r2 = dot(p, p), r = sqrt(r2); low = min(low, r); if (r < 1.02) { eaten = 1.0; break; } if (r > ${(REACH + 0.05).toFixed(2)} && dot(p, d) > 0.0) break; float dt = clamp((r - 0.9) * 0.16, 0.035, 0.42); vec3 was = p; d += -1.5 * L2 * p / (r2 * r2 * r) * dt; p += d * dt;
            float now = dot(p, uTilt); if (now * last < 0.0) { vec3 x = mix(was, p, abs(last) / (abs(last) + abs(now))); vec4 k = disc(x, normalize(d), side, fwd); col += k.rgb * k.a * open; open *= 1.0 - k.a * 0.85; } last = now; }
          float hush = exp(-max(0.0, low - 1.6) * 1.9); col += vec3(1.0, 0.80, 0.46) * (1.0 - eaten) * open * exp(-abs(low - 1.55) * 16.0) * 1.1;
          float a = max(max(eaten, 1.0 - open), hush * 0.8); a = max(a, min(1.0, max(col.r, col.g))); a *= smoothstep(${(REACH * REACH).toFixed(2)}, ${(REACH * REACH * 0.72).toFixed(2)}, dot(ro, ro) - b * b) * smoothstep(0.45, 1.1, length(vW - cameraPosition));
          if (a < 0.004) discard; gl_FragColor = vec4(min(col / max(a, 0.25), vec3(mix(0.86, 1.9, smoothstep(12.0, 28.0, length(uAt - cameraPosition))))), a); }` }));
    hole.position.y = UP; hole.frustumCulled = false; hole.renderOrder = 6; g.add(hole);
    // Dust from the ground spirals up and in.
    const swirl = new THREE.Points(dust, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms,
      vertexShader: `attribute vec4 seed; uniform float uTime, uGone, uPx, uSeed; varying float vA; varying vec3 vC; void main(){ float t = fract(seed.x + uTime * (0.10 + 0.10 * seed.y)), k = 1.0 - t, r = 0.62 + 2.7 * pow(k, 1.25) * (0.55 + 0.45 * seed.z), a = seed.w * 6.283 + uSeed + 6.5 / (0.45 + r) + uTime * 0.5; vec3 q = vec3(cos(a) * r, mix(${UP.toFixed(2)}, -0.28, smoothstep(0.2, 0.95, k)) + (seed.z - 0.5) * 0.16, sin(a) * r);
        q = mix(q, vec3(0.0, ${UP.toFixed(2)}, 0.0), clamp(uGone, 0.0, 1.0)); vA = smoothstep(0.0, 0.15, t) * (0.25 + 0.75 * t) * (1.0 - smoothstep(0.6, 1.0, uGone)); vC = mix(vec3(0.75, 0.62, 0.50), vec3(1.0, 0.66, 0.24) * 1.6, t); vec4 mv = modelViewMatrix * vec4(q, 1.0), mid = modelViewMatrix * vec4(0.0, ${UP.toFixed(2)}, 0.0, 1.0); if (length(mv.xy / mv.z - mid.xy / mid.z) * -mid.z < 0.74) vA *= step(mid.z + 0.5, mv.z) * 0.5; gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * (0.026 + 0.03 * seed.y) / -mv.z, 1.0, 14.0); }`,
      fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC, vA * max(0.0, 1.0 - r)); }' })); swirl.frustumCulled = false; swirl.renderOrder = 7; g.add(swirl);
    // The stain says where it really is: dark ground, with streaks drawn in.
    const stain = new THREE.Mesh(flat, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz / 3.2; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uGone, uSeed; varying vec2 vP; ${NOISE} void main(){ float r = length(vP), a = atan(vP.y, vP.x) + 1.5 / (r + 0.2) - uTime * 0.55; float n = vnoise(vec2(cos(a) * 5.0 + uSeed, sin(a) * 5.0) + r * 1.2); float dark = smoothstep(0.62, 0.08, r) * 0.86, streak = smoothstep(0.42, 0.75, n) * smoothstep(1.0, 0.55, r) * smoothstep(0.12, 0.45, r);
        float warm = streak * smoothstep(0.8, 0.3, r) * 0.55; float al = max(dark, streak * 0.6) * (1.0 - smoothstep(0.1, 0.9, uGone)); gl_FragColor = vec4(vec3(0.9, 0.42, 0.12) * warm * 0.5, al); }` })); stain.renderOrder = 1; scene.add(stain); scene.add(g);

    return { g, hole, uniforms, stain, gone: s.alive ? 0 : 1.4 };
  };
  const all = game.shadows.map(make), near = [0, 1].map(() => { const l = new THREE.PointLight('#ffa04c', 0, 7.5, 1.7); scene.add(l); return l; }), tilt = new THREE.Vector3();
  return { all, RS, UP, resize(h) { for (const o of all) o.uniforms.uPx.value = h; }, update(dt, pos, time) {
    const close = [];
    game.shadows.forEach((s, i) => {
      const o = all[i]; o.gone = s.alive ? 0 : Math.min(1.4, o.gone + dt * 1.25); const on = o.gone < 1.05; o.g.visible = o.stain.visible = on; o.uniforms.uGone.value = o.gone; if (!on) return;
      o.g.position.set(s.px, s.py, s.pz); o.uniforms.uAt.value.set(s.px, s.py + UP, s.pz); tilt.set(Math.sin(time * 0.23 + i * 2.1) * 0.2 + 0.16, 1, Math.cos(time * 0.19 + i * 1.3) * 0.18 + 0.12).normalize(); o.uniforms.uTilt.value.copy(tilt);
      const g = groundAt(s.px, s.pz); o.stain.visible = !!g; if (g) o.stain.position.set(s.px, g.y + 0.07, s.pz); close.push([Math.hypot(pos.x - s.px, pos.z - s.pz), o]);
    });
    close.sort((a, b) => a[0] - b[0]); near.forEach((l, i) => { const c = close[i]; l.intensity = c ? 9 * (1 - Math.min(1, c[1].gone)) * (1 - THREE.MathUtils.smoothstep(c[0], 14, 26)) : 0; if (c) l.position.copy(c[1].uniforms.uAt.value); });
  } };
}
