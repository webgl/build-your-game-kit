// The jellyfish that carries the diver. It swims in when a glide starts, beats slowly while it holds them, and drifts off upward when they let go.
import * as THREE from 'three';
import { shared } from './light.js';
import { halo } from './lamps.js';

const LAG = 'uniform vec3 uLag; uniform float uTime, uBeat;';
export function createJelly(scene, { scale = 1, tint = '#ff6fd0', deep = '#7a3cff' } = {}) {
  const g = new THREE.Group(), uniforms = { uTime: shared.uTime, uBeat: { value: 0 }, uLag: { value: new THREE.Vector3() }, uAlpha: { value: 1 }, uTint: { value: new THREE.Color(tint) }, uDeep: { value: new THREE.Color(deep) } };
  const bellShape = `float t = uv.y, squeeze = uBeat * smoothstep(0.35, 1.0, t); vec3 q = position; q.xz *= 1.0 - 0.24 * squeeze; q.y -= 0.16 * squeeze; q.xz += uLag.xz * 0.05 * t * t;`;
  const rows = 30, seg = 64, pos = [], uv = [], index = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const t = i / rows, a = (j / seg) * Math.PI * 2, th = t * 1.82, lobe = 1 + 0.055 * Math.cos(a * 12) * Math.pow(t, 5), r = Math.sin(th) * 1.22 * lobe, y = Math.cos(th) * 0.92 - 0.05 * Math.cos(a * 12) * Math.pow(t, 6); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(j / seg, t); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const bellGeo = new THREE.BufferGeometry(); bellGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bellGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bellGeo.setIndex(index); bellGeo.computeVertexNormals();
  const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms, ...o });
  const bell = new THREE.Mesh(bellGeo, mat({
    vertexShader: `${LAG} varying vec2 vUv; varying vec3 vN, vV, vP; void main(){ ${bellShape} vUv = uv; vP = position; vec4 mv = modelViewMatrix * vec4(q, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uTint, uDeep; uniform float uTime, uAlpha, uBeat; varying vec2 vUv; varying vec3 vN, vV, vP; void main(){ float f = 1.0 - clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), a = vUv.x * 6.28318, t = vUv.y;
      float ribs = pow(0.5 + 0.5 * cos(a * 24.0), 6.0) * smoothstep(0.25, 0.8, t), hem = smoothstep(0.86, 0.97, t), dots = smoothstep(0.55, 0.9, sin(a * 24.0) * sin(t * 40.0)) * smoothstep(0.1, 0.5, t) * (1.0 - hem);
      vec2 c = vP.xz; float clover = 0.0; for (int i = 0; i < 4; i++) { float q = float(i) * 1.5708 + 0.785; float d = length(c - vec2(cos(q), sin(q)) * 0.4); clover += smoothstep(0.075, 0.0, abs(d - 0.21)); } clover *= step(t, 0.62);
      vec3 col = mix(uDeep * 0.55, uTint, clamp(f * 0.9 + t * 0.35, 0.0, 1.0)) * (0.55 + 1.05 * pow(f, 1.6)); col += uTint * ribs * 0.35 + vec3(1.0, 0.86, 0.96) * (hem * 0.55 + dots * 0.22) + vec3(1.0, 0.72, 0.5) * clover * 0.6;
      gl_FragColor = vec4(col * 1.12, clamp(0.34 + 0.55 * pow(f, 1.3) + 0.25 * ribs + 0.5 * hem + 0.4 * clover + dots * 0.2, 0.0, 0.96) * uAlpha); }` })); bell.renderOrder = 7; g.add(bell);

  // Ribbons: thin ones from the rim, frilled ones from the middle. The water bends them back along the path.
  const strip = (list, segs) => { const p = [], u = [], s = [], ix = []; for (const [x, z, len, wide, frill, ph] of list) { const base = p.length / 3, tx = -z / (Math.hypot(x, z) || 1), tz = x / (Math.hypot(x, z) || 1); for (let i = 0; i <= segs; i++) for (const e of [-1, 1]) { const t = i / segs, w = wide * (frill ? Math.sin(Math.PI * Math.min(0.96, 0.18 + t * 0.8)) : 1 - 0.75 * t); p.push(x + tx * e * w, -t * len, z + tz * e * w); u.push(e, t); s.push(ph, frill); } for (let i = 0; i < segs; i++) { const a = base + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); b.setAttribute('kind', new THREE.Float32BufferAttribute(s, 2)); b.setIndex(ix); return b; };
  const list = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; list.push([Math.cos(a) * 1.14, Math.sin(a) * 1.14, 2.1 + 0.9 * Math.abs(Math.sin(i * 2.3)), 0.017, 0, i * 1.9]); } for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; list.push([Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1.5 + 0.35 * (i % 3), 0.13, 1, i * 2.7]); }
  const arms = new THREE.Mesh(strip(list, 22), mat({
    vertexShader: `${LAG} attribute vec2 kind; varying vec2 vUv; varying float vF; void main(){ vUv = uv; vF = kind.y; float t = uv.y; vec3 q = position; q.xz *= 1.0 - 0.24 * uBeat * (1.0 - t); q.y -= 0.1 * uBeat - 0.12 + kind.y * -0.1; q.xz += uLag.xz * t * t * mix(1.25, 0.8, kind.y); q.y += uLag.y * t * t;
      float w = uTime * 1.7 - t * 6.0 + kind.x; q.x += sin(w) * 0.16 * t; q.z += cos(w * 0.87 + 1.0) * 0.16 * t; q.y += kind.y * uv.x * sin(t * 26.0 + uTime * 1.2 + kind.x) * 0.05; q.x += kind.y * uv.x * cos(t * 23.0 + kind.x) * 0.05; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
    fragmentShader: `uniform vec3 uTint, uDeep; uniform float uAlpha; varying vec2 vUv; varying float vF; void main(){ float e = abs(vUv.x), t = vUv.y; vec3 c = mix(mix(uTint, vec3(1.0, 0.9, 0.97), 0.35), uDeep, t * 0.7); float a = mix(0.75 * (1.0 - t * 0.8), (0.35 + 0.55 * pow(e, 3.0)) * (1.0 - t * 0.65), vF); gl_FragColor = vec4(c * 1.15, a * uAlpha); }` })); arms.renderOrder = 6; arms.frustumCulled = false; g.add(arms);
  const glow = halo(4.6, 0.2, tint); glow.position.y = 0.25; g.add(glow); g.visible = false; g.scale.setScalar(scale); scene.add(g);
  return { g, uniforms, glow, set alpha(v) { uniforms.uAlpha.value = v; glow.material.opacity = 0.2 * v; } };
}
