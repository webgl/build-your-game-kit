// Black space, a ringed giant on the horizon, its rings spread out under the asteroids, moons and one far galaxy.
import * as THREE from 'three';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { NOISE, PLANET, SUN, shared, v3 } from './light.js';
import { halo } from './glow.js';

const far = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }; // az: degrees to the right of straight ahead
const PINNED = 'gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (modelMatrix * vec4(position, 1.0)).xyz, 1.0); gl_Position.z = gl_Position.w * 0.999999;'; // at infinity: turns with the camera, never moves, sits behind everything

export function createSky(scene, renderer) {
  // The still part of the sky is painted once into a cube: dust lanes and a pale river of stars.
  const paint = (probe) => new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; ${NOISE}
      void main(){ vec3 d = normalize(vD), axis = normalize(vec3(0.52, 0.78, -0.34)); float off = dot(d, axis);
        float warp = fbm3(d * 3.1 + 4.0), band = exp(-pow((off + (warp - 0.5) * 0.34) / 0.23, 2.0)), dust = fbm3(d * 6.5 + warp * 2.0), lane = smoothstep(0.42, 0.66, fbm3(d * 5.0 + 20.0)) * exp(-pow(off / 0.11, 2.0));
        vec3 c = vec3(0.0042, 0.0038, 0.0046) + vec3(0.030, 0.024, 0.021) * band * (0.35 + 1.3 * dust) + vec3(0.050, 0.011, 0.014) * pow(warp, 3.0) * smoothstep(0.35, 0.75, dust) * 1.5;
        c *= 1.0 - 0.75 * lane;
        ${probe ? `float s = max(0.0, dot(d, ${v3(SUN)})); c = c * 2.0 + vec3(1.0, 0.95, 0.86) * (smoothstep(0.93, 0.965, s) * 26.0 + pow(s, 8.0) * 0.5) + vec3(0.42, 0.34, 0.24) * smoothstep(0.06, -0.35, d.y) + vec3(0.8, 0.6, 0.38) * smoothstep(0.86, 0.96, dot(d, normalize(vec3(0.3, 0.02, -0.95)))) * 0.8 + vec3(0.16, 0.16, 0.17) * smoothstep(0.1, 0.9, d.y);` : ''}
        gl_FragColor = vec4(c, 1.0); }` }));
  const room = new THREE.Scene(), eye = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter }), cube = new THREE.CubeCamera(0.1, 1000, eye), tone = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping; const dome = paint(false); room.add(dome); cube.update(renderer, room); room.remove(dome); scene.background = eye.texture;
  const pmrem = new THREE.PMREMGenerator(renderer); room.add(paint(true)); scene.environment = pmrem.fromScene(room, 0.01, 1, 1200).texture; scene.environmentIntensity = 0.55; pmrem.dispose(); renderer.toneMapping = tone;

  // Stars in every direction, below as well as above. No twinkle: there is no air.
  const rand = createSeededRandom(77), n = 3400, pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), mag = new Float32Array(n), axis = new THREE.Vector3(0.52, 0.78, -0.34).normalize(), d = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * rand(), a = rand() * Math.PI * 2, q = Math.sqrt(1 - y * y); d.set(Math.cos(a) * q, y, Math.sin(a) * q); if (i % 5 < 2) d.addScaledVector(axis, -d.dot(axis) * (0.75 + 0.2 * rand())).normalize();
    pos.set([d.x * 800, d.y * 800, d.z * 800], i * 3); mag[i] = 0.12 + 0.88 * Math.pow(rand(), 7); const t = rand(); c.set(t < 0.14 ? '#ffc58a' : t < 0.24 ? '#ff9f7a' : t < 0.4 ? '#fff0c8' : '#ffffff'); tint.set([c.r, c.g, c.b], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('mag', new THREE.BufferAttribute(mag, 1)); sg.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
  const uPx = { value: 1 }, stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx },
    vertexShader: `attribute float mag; attribute vec3 tint; uniform float uPx; varying float vA; varying vec3 vC; void main(){ vA = 0.42 + mag * 1.2; vC = tint; ${PINNED.replace('(modelMatrix * vec4(position, 1.0)).xyz', 'position')} gl_PointSize = uPx * (2.1 + mag * 4.6); }`,
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * 1.25, vA * pow(max(0.0, 1.0 - r), 1.5)); }' }));
  stars.frustumCulled = false; stars.renderOrder = -990; scene.add(stars);

  const board = (dir, half, order, uniforms, fragmentShader) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms, vertexShader: `varying vec2 vP; void main(){ vP = position.xy; ${PINNED} }`, fragmentShader })); m.position.copy(dir).multiplyScalar(780); m.lookAt(0, 0, 0); m.scale.setScalar(Math.tan(half * Math.PI / 180) * 780); m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m; };
  const spiral = (az, el, half, t, flat) => { const m = board(far(az, el), half, -988, { uTime: shared.uTime }, `uniform float uTime; varying vec2 vP; ${NOISE}
    void main(){ float t = ${t.toFixed(2)}; vec2 p = mat2(cos(t), -sin(t), sin(t), cos(t)) * vP; p.y *= ${flat.toFixed(2)}; float r = length(p), a = atan(p.y, p.x) + log(r + 0.02) * 2.7 + uTime * 0.012; float arm = pow(0.5 + 0.5 * cos(a * 2.0), 2.2), n = fbm(p * 7.0 + 3.0);
      float disc = exp(-r * 3.4) * smoothstep(1.0, 0.7, r); vec3 c = mix(vec3(1.0, 0.42, 0.36), vec3(1.0, 0.86, 0.66), exp(-r * 4.0)) * disc * (0.15 + arm * (0.35 + 1.1 * n)) * 1.15 + vec3(1.0, 0.9, 0.72) * exp(-r * r * 210.0) * 1.3; gl_FragColor = vec4(c, 1.0); }`); m.material.blending = THREE.AdditiveBlending; }; spiral(-178, 11, 11, 0.62, 2.5); spiral(97, 11, 17, -0.45, 2.1);
  // Moons, lit by the same sun, so each shows its proper phase.
  const moon = (az, el, half, light, dark, seed) => { const dir = far(az, el), m = board(dir, half * 1.04, -985, { uSun: { value: new THREE.Vector3() } }, `uniform vec3 uSun; varying vec2 vP; ${NOISE}
    void main(){ vec2 p = vP * 1.04; float r2 = dot(p, p); if (r2 > 1.0) discard; vec3 nn = vec3(p, sqrt(1.0 - r2)); float n = fbm3(nn * 3.0 + ${seed.toFixed(1)}), pits = 0.0; vec2 q = nn.xy / (0.45 + nn.z) * 3.0;
      for (int k = 0; k < 2; k++) { vec2 i = floor(q), f = fract(q) - 0.5; vec2 o = vec2(h21(i + ${seed.toFixed(1)}), h21(i + 7.7)) - 0.5; float cr = 0.12 + 0.28 * h21(i + 3.1), dd = length(f - o * 0.4) / cr; vec2 away = normalize(f - o * 0.4 + 1e-4); pits += (dd < 1.0 ? -dd : exp(-(dd - 1.0) * 5.0)) * dot(away, uSun.xy) * 0.5; q *= 2.1; }
      float lit = smoothstep(-0.03, 0.55, dot(nn, uSun) + pits * 0.35 * nn.z); vec3 col = mix(${v3(new THREE.Color(dark))}, ${v3(new THREE.Color(light))}, smoothstep(0.3, 0.68, n)) * (lit * 1.0 + 0.012); gl_FragColor = vec4(col, smoothstep(1.0, 0.975, r2)); }`);
    m.updateMatrixWorld(true); m.material.uniforms.uSun.value.copy(SUN).applyQuaternion(m.quaternion.clone().invert()); return m; };
  moon(-47, 9, 6.2, '#d8b9a4', '#7a5648', 3); moon(-97, 7, 8.5, '#d9d2c4', '#77716a', 11); moon(33, 21, 1.9, '#e6e2da', '#8a857c', 41);
  const glare = halo(150, 0.8, '#fff2d6'), disc = halo(46, 1, '#ffffff'); for (const s of [glare, disc]) { s.position.copy(SUN).multiplyScalar(760); s.material.depthTest = true; scene.add(s); }

  const giant = new THREE.Mesh(new THREE.SphereGeometry(PLANET.radius, 128, 80), new THREE.ShaderMaterial({ uniforms: shared,
    vertexShader: 'varying vec3 vN, vW; void main(){ vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vN, vW; ${NOISE}
      void main(){ vec3 nn = normalize(vN); float lat = asin(clamp(nn.y, -1.0, 1.0)), lon = atan(nn.x, nn.z) + uTime * 0.0016;
        vec2 q = vec2(lon * 5.0, lat * 17.0); float w = fbm(q * vec2(1.0, 0.8) + fbm(q * 1.7) * 1.4) - 0.5, w2 = fbm(q * vec2(3.2, 2.6) + 9.0) - 0.5;
        float b = lat * 8.5 + w * 0.62 + w2 * 0.16, k = vnoise(vec2(b * 1.55, 3.3)), k2 = vnoise(vec2(b * 4.6, 8.1));
        vec3 c = mix(vec3(0.60, 0.20, 0.10), vec3(0.93, 0.70, 0.42), smoothstep(0.22, 0.6, k)); c = mix(c, vec3(0.98, 0.90, 0.72), smoothstep(0.55, 0.86, k)); c = mix(c, vec3(0.42, 0.13, 0.09), smoothstep(0.62, 0.92, k2) * 0.5); c *= 0.9 + w2 * 0.5;
        vec2 e = vec2(lon + 2.72, lat - 0.36) * vec2(1.0, 2.1); float eye = length(e); c = mix(c, mix(vec3(0.99, 0.93, 0.80), vec3(0.78, 0.26, 0.12), smoothstep(0.02, 0.12, eye + w * 0.06)), smoothstep(0.17, 0.12, eye + w * 0.05) * 0.85);
        float ndl = dot(nn, ${v3(SUN)}), lit = smoothstep(-0.10, 0.62, ndl); vec3 v = normalize(cameraPosition - vW); float rim = pow(1.0 - max(0.0, dot(nn, v)), 3.0);
        c = c * lit * 0.78 + vec3(1.0, 0.66, 0.36) * rim * smoothstep(-0.15, 0.5, ndl) * 0.55 + c * 0.006; gl_FragColor = vec4(c, 1.0); }` }));
  giant.position.copy(PLANET.center); giant.frustumCulled = false; giant.renderOrder = -900; scene.add(giant);

  // The rings, seen from just above. Bands are a function of distance from the giant; each octave fades before it can alias.
  const rings = new THREE.Mesh(new THREE.RingGeometry(PLANET.inner, PLANET.outer, 220, 6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vW; ${NOISE}
      float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h11(i), h11(i + 1.0), f); }
      void main(){ vec3 rel = vW - ${v3(PLANET.center)}; float r = length(rel.xz), fw = max(fwidth(r), 1e-3), f = 0.011, a = 0.62, v = 0.0;
        for (int i = 0; i < 7; i++) { v += a * (n1(r * f + float(i) * 17.3) - 0.5) * (1.0 - smoothstep(0.2, 0.8, fw * f)); f *= 2.15; a *= 0.72; }
        float d = clamp(0.46 + v * 1.25, 0.0, 1.0); d *= 1.0 - 0.94 * exp(-pow((r - 742.0) / 13.0, 2.0)); d *= 1.0 - 0.9 * exp(-pow((r - 905.0) / 7.0, 2.0)); d *= smoothstep(${PLANET.inner.toFixed(1)}, ${(PLANET.inner + 40).toFixed(1)}, r) * smoothstep(${PLANET.outer.toFixed(1)}, ${(PLANET.outer - 70).toFixed(1)}, r);
        vec3 c = mix(vec3(0.21, 0.185, 0.175), vec3(0.80, 0.73, 0.62), smoothstep(0.2, 0.85, d + 0.35 * (n1(r * 0.017 + 40.0) - 0.5)));
        float dist = distance(vW, cameraPosition), grain = vnoise(vec2(vW.x + uTime * 0.7, vW.z) * 1.9) * 0.6 + vnoise(vec2(vW.x + uTime * 0.7, vW.z) * 0.6) * 0.4; c *= mix(1.0, 0.55 + 0.9 * grain, exp(-dist * 0.013));
        vec3 ray = (vW - cameraPosition) / dist, eyeC = ${v3(PLANET.center)} - cameraPosition; float along = dot(eyeC, ray), off = length(eyeC - ray * along); // the far side fades before the giant's unlit edge, which would cut it off in mid-air
        vec3 toC = ${v3(PLANET.center)} - vW; float al = dot(toC, ${v3(SUN)}), miss = sqrt(max(0.0, dot(toC, toC) - al * al)); float shade = al > 0.0 ? smoothstep(${(PLANET.radius - 8).toFixed(1)}, ${(PLANET.radius + 8).toFixed(1)}, miss) : 1.0;
        gl_FragColor = vec4(c * (0.03 + 0.5 * shade) * (0.55 + 0.45 * smoothstep(30.0, 420.0, dist)), d * 0.88 * smoothstep(1520.0, 1080.0, dist) * mix(1.0, smoothstep(${PLANET.radius.toFixed(1)}, ${(PLANET.radius * 1.7).toFixed(1)}, off), smoothstep(-60.0, 60.0, dist - along))); }` }));
  rings.position.copy(PLANET.center); rings.frustumCulled = false; rings.renderOrder = -800; scene.add(rings);

  // Close to, the rings are boulders of dirty ice, all drifting the same way.
  const ice = new THREE.IcosahedronGeometry(1, 0), chunks = new THREE.InstancedMesh(ice, new THREE.MeshStandardMaterial({ color: '#8f877c', roughness: 0.9, flatShading: true }), 1300), o = new THREE.Object3D();
  for (let i = 0; i < chunks.count; i++) { o.position.set(-140 + rand() * 380, PLANET.center.y + (rand() - 0.5) * 2.6, 60 - rand() * 330); o.rotation.set(rand() * 6, rand() * 6, rand() * 6); const s = 0.16 + 1.5 * Math.pow(rand(), 4); o.scale.set(s, s * (0.6 + rand() * 0.4), s * (0.7 + rand() * 0.5)); o.updateMatrix(); chunks.setMatrixAt(i, o.matrix); }
  chunks.frustumCulled = false; scene.add(chunks);
  return { resize(h) { uPx.value = Math.max(0.8, h / 1080); }, update(dt) { chunks.position.x -= dt * 0.7; } };
}
