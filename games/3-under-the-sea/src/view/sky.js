// The water itself: a dome that glows faintly from far overhead, shafts of light, the sea bed in the dark below, and drifting snow.
import * as THREE from 'three';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { CLOUD_Y, ISLANDS, TRAIL } from '../mechanics/layout.js';
import { AIR, CAUSTIC, LAMPLIGHT, NOISE, SEA, SUN, enchant, shared, v3 } from './light.js';
import { Kit, taper } from './kit.js';

export function createSky(scene, renderer) {
  const uShaft = { value: 1 }, U = new THREE.Vector3(0, 0, 1).cross(SUN).normalize(), V = SUN.clone().cross(U);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uTime: shared.uTime, uDawn: shared.uDawn, uShaft },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: `uniform float uTime, uDawn, uShaft; varying vec3 vDir; ${NOISE} ${AIR}
      void main(){ vec3 d = normalize(vDir), c = seaAir(d); vec2 q = normalize(vec2(dot(d, ${v3(U)}), dot(d, ${v3(V)})) + 1e-5); float s = dot(d, ${v3(SUN)});
        float ray = vnoise(q * 5.0 + uTime * 0.05) * 0.6 + vnoise(q * 13.0 - uTime * 0.07 + 9.0) * 0.4; ray = smoothstep(0.42, 0.9, ray);
        c += ${v3(SEA.glow)} * ray * smoothstep(-0.25, 0.85, s) * (1.0 - smoothstep(0.93, 1.0, s)) * 0.12 * uShaft; c += ${v3(SEA.teal)} * uDawn * 0.22 * smoothstep(-0.25, 0.2, d.y);
        c += (h21(gl_FragCoord.xy) - 0.5) * 0.004; gl_FragColor = vec4(c, 1.0); }` }));
  dome.frustumCulled = false; dome.renderOrder = -1000;

  // Image-based light from this very water, so shaded sides pick up teal instead of flat grey.
  const pmrem = new THREE.PMREMGenerator(renderer), probe = new THREE.Scene(); probe.add(dome);
  scene.environment = pmrem.fromScene(probe, 0.03, 1, 1200).texture; scene.environmentIntensity = 1.05; pmrem.dispose(); scene.add(dome);

  // The sea bed, far below the reefs: dunes, slow light, and a scatter of living sparks.
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 150, 150).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: shared,
    vertexShader: `varying vec3 vW; varying float vH; ${NOISE} void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vH = fbm(w.xz * 0.03); w.y += (vH - 0.5) * 9.0; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uDawn; varying vec3 vW; varying float vH; ${NOISE} ${AIR} ${LAMPLIGHT} ${CAUSTIC}
      void main(){ vec2 q = vW.xz; float n = fbm(q * 0.03 + 0.4), rip = 0.5 + 0.5 * sin(q.y * 1.7 + q.x * 0.6 + fbm(q * 0.12) * 9.0);
        vec3 c = mix(${v3(new THREE.Color('#041a33'))}, ${v3(new THREE.Color('#0e4a63'))}, smoothstep(0.3, 0.75, vH) * 0.8 + rip * 0.16);
        c += ${v3(SEA.glow)} * caustic(q * 0.03, uTime * 0.3) * 0.1;
        vec2 cell = floor(q * 0.55), f = fract(q * 0.55) - 0.5; float r = h21(cell), spark = smoothstep(0.17, 0.0, length(f + (vec2(h21(cell + 3.1), h21(cell + 7.7)) - 0.5) * 0.6)) * step(0.86, r) * smoothstep(0.42, 0.62, n);
        c += mix(vec3(0.1, 0.9, 0.8), vec3(0.75, 0.25, 1.0), step(0.93, r)) * spark * (0.45 + 0.3 * sin(uTime * 0.8 + r * 60.0));
        for (int i = 0; i < 6; i++) { float w = uLamps[i].w; if (w > 0.0) c += uTint[i] * exp(-dot(q - uLamps[i].xz, q - uLamps[i].xz) / 420.0) * min(1.0, w / 16.0) * (0.12 + 0.3 * vH); }
        vec3 dir = normalize(vW - cameraPosition); float far = 1.0 - exp(-pow(distance(vW, cameraPosition) * (0.0125 - 0.005 * uDawn), 1.5));
        gl_FragColor = vec4(mix(c, seaAir(dir), far), 1.0); }` }));
  bed.position.y = CLOUD_Y - 2; bed.frustumCulled = false; scene.add(bed);

  // Shafts of light hang in the water at fixed places, so they slide past as you swim by.
  const rand = createSeededRandom(77), n = 26, shaftGeo = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1); shaftGeo.index = quad.index; shaftGeo.attributes.position = quad.attributes.position; shaftGeo.attributes.uv = quad.attributes.uv;
  const place = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const is = ISLANDS[i % ISLANDS.length], a = rand() * 6.283, d = is.r * (1.3 + rand() * 1.6) + 6; place.set([is.x + Math.cos(a) * d, is.z + Math.sin(a) * d, 2.4 + rand() * 4.5, rand() * 100], i * 4); }
  shaftGeo.setAttribute('place', new THREE.InstancedBufferAttribute(place, 4)); shaftGeo.instanceCount = n;
  const shafts = new THREE.Mesh(shaftGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: shared.uTime, uShaft },
    vertexShader: `attribute vec4 place; varying vec2 vUv; varying float vA, vS; uniform float uTime; void main(){ vUv = uv; vS = place.w; vec3 foot = vec3(place.x, 0.0, place.y); vec2 to = normalize(cameraPosition.xz - foot.xz); vec3 side = vec3(to.y, 0.0, -to.x);
      float h = position.y + 0.5; vec3 w = foot + side * position.x * place.z * (0.7 + 0.6 * (1.0 - h)) + vec3(${(SUN.x / SUN.y).toFixed(3)}, 1.0, ${(SUN.z / SUN.y).toFixed(3)}) * (h * 62.0 - 15.0); float d = distance(w, cameraPosition);
      vA = smoothstep(5.0, 16.0, d) * (1.0 - smoothstep(60.0, 130.0, d)) * (0.55 + 0.45 * sin(uTime * 0.23 + place.w)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vA, vS; uniform float uTime, uShaft; ${NOISE} void main(){ float x = abs(vUv.x - 0.5) * 2.0, st = 0.55 + 0.45 * vnoise(vec2(vUv.x * 7.0 + vS, uTime * 0.12)); float a = pow(max(0.0, 1.0 - x), 1.6) * st * smoothstep(0.0, 0.4, vUv.y) * smoothstep(1.0, 0.65, vUv.y); gl_FragColor = vec4(${v3(SEA.glow)}, max(0.0, a * vA) * 0.075 * uShaft); }` }));
  shafts.frustumCulled = false; shafts.renderOrder = 3; scene.add(shafts);

  // Marine snow: a box of specks that wraps round the lens, so there is always some nearby.
  const m = 1500, at = new Float32Array(m * 3), sz = new Float32Array(m); for (let i = 0; i < m; i++) { at.set([rand() * 44, rand() * 26, rand() * 44], i * 3); sz[i] = 0.35 + rand() * rand() * 1.3; }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(at, 3)); snowGeo.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); const uPx = { value: 1 };
  const snow = new THREE.Points(snowGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uPx },
    vertexShader: `attribute float sz; uniform float uTime, uPx; varying float vA; void main(){ vec3 box = vec3(44.0, 26.0, 44.0), p = position + vec3(sin(uTime * 0.21 + position.y) * 0.8 + uTime * 0.12, -uTime * 0.22 * sz, cos(uTime * 0.17 + position.x) * 0.8);
      p = mod(p - cameraPosition, box) - box * 0.5; vec4 mv = viewMatrix * vec4(p + cameraPosition, 1.0); float d = length(p); vA = smoothstep(1.2, 4.0, d) * (1.0 - smoothstep(9.0, 21.0, d)); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * 0.026 * sz / max(0.1, -mv.z), 1.0, 14.0); }`,
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.62, 0.9, 0.95), vA * 0.5 * smoothstep(1.0, 0.2, r)); }' }));
  snow.frustumCulled = false; snow.renderOrder = 4; scene.add(snow);

  // Kelp climbs from the sea bed round the reefs, well clear of every line the diver travels.
  const kelp = new Kit(31), GREEN = '#3f8a4c'; kelp.add(taper([[0, 0, 0], [0.05, 0.35, 0], [-0.04, 0.7, 0.03], [0, 1, 0]], () => 0.0055, 26, 4), GREEN);
  for (let i = 0; i < 84; i++) { const y = 0.05 + (i / 84) * 0.94, a = i * 2.4, leaf = new THREE.PlaneGeometry(0.0115, 0.085, 1, 4).translate(0, 0.0425, 0), p = leaf.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getY(j) / 0.085; p.setX(j, p.getX(j) * Math.sin(Math.PI * Math.min(0.97, t * 0.9 + 0.12)) * 1.6); p.setZ(j, 0.034 * t * t); } leaf.computeVertexNormals(); kelp.add(leaf, i % 3 ? '#4f9c50' : '#8fae4a', [0, y, 0], [0.75, a, 0], 1, { vary: 0.2 }); }
  const kelpGeo = kelp.geometry(), spots = [], legs = TRAIL.slice(0, -1).map((t, i) => [t.pts.at(-1), TRAIL[i + 1].pts[0]]);
  const clear = (x, z) => legs.every(([a, b], i) => { const ux = b.x - a.x, uz = b.z - a.z, k = Math.min(1, Math.max(0, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz))); return Math.hypot(x - a.x - ux * k, z - a.z - uz * k) > (i === 3 ? 27 : 11); }); // the long glide keeps its view of the whale
  for (const is of ISLANDS) if (is.big) for (let i = 0; i < 9; i++) { const a0 = rand() * 6.283; for (let j = 0; j < 7; j++) { const a = a0 + (rand() - 0.5) * 0.36, d = is.r * 1.32 + rand() * 7, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; if (clear(x, z) && ISLANDS.every((o) => Math.hypot(x - o.x, z - o.z) > o.r * 1.25)) spots.push([x, z, 17 + is.y + rand() * 9, rand() * 6.283]); } }
  const kelpMat = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), { sway: 0, clear: true, glow: 0.1 }), base = kelpMat.onBeforeCompile;
  kelpMat.onBeforeCompile = (s, r) => { base(s, r); s.vertexShader = s.vertexShader.replace('vWorldAt = (modelMatrix', 'float kh = position.y * position.y; vec2 drift = vec2(sin(uTime * 0.5 + rootAt.x + position.y * 3.0), cos(uTime * 0.41 + rootAt.z + position.y * 2.6)) * 1.9 * kh; worldAt4.xz += drift; mvPosition.xyz += (viewMatrix * vec4(drift.x, 0.0, drift.y, 0.0)).xyz; gl_Position = projectionMatrix * mvPosition; vWorldAt = (modelMatrix'); }; kelpMat.customProgramCacheKey = () => 'sea-kelp';
  const forest = new THREE.InstancedMesh(kelpGeo, kelpMat, spots.length), tmp = new THREE.Object3D(); spots.forEach(([x, z, h, r], i) => { tmp.position.set(x, CLOUD_Y - 1, z); tmp.rotation.set(0, r, 0); tmp.scale.set(h * 0.85, h, h * 0.85); tmp.updateMatrix(); forest.setMatrixAt(i, tmp.matrix); }); forest.frustumCulled = false; scene.add(forest);

  // Dark sea mounts far off, only shapes in the water.
  const mount = new Kit(33); for (const [x, z, r, h] of [[0, 0, 1, 1], [0.8, 0.3, 0.7, 0.68], [-0.7, 0.4, 0.62, 0.5], [0.2, -0.8, 0.5, 0.8]]) { const g = new THREE.CylinderGeometry(0.07, 1, 1, 13, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.2 * Math.sin(a * 3 + y * 7) + 0.12 * Math.sin(y * 19 + a * 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } mount.add(g, '#1d4f66', [x, h / 2, z], [0, 0, 0], [r, h, r], { flat: true }); }
  const mounts = new THREE.InstancedMesh(mount.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), 30); let made = 0;
  for (let tries = 0; made < 30 && tries < 900; tries++) { const x = -190 + rand() * 400, z = 110 - rand() * 420; if (ISLANDS.some((o) => Math.hypot(x - o.x, z - o.z) < 62)) continue; tmp.position.set(x, CLOUD_Y - 3, z); tmp.rotation.set(0, rand() * 6.283, 0); const s = 9 + rand() * 13; tmp.scale.set(s, 24 + rand() * 38, s); tmp.updateMatrix(); mounts.setMatrixAt(made++, tmp.matrix); } mounts.count = made; mounts.frustumCulled = false; scene.add(mounts);

  return { resize(h) { uPx.value = h; }, update(dt, camera, dawn) { shared.uDawn.value = dawn; uShaft.value = 1 + dawn * 0.5; scene.fog.density = THREE.MathUtils.lerp(0.0135, 0.0062, dawn); bed.position.x = Math.round(camera.position.x / 6) * 6; bed.position.z = Math.round(camera.position.z / 6) * 6; } };
}
