// Small modelling kit: coloured, bevelled parts merged into one mesh per prop, plus the cratered moon-dust maps every asteroid wears.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3();
export class Kit {
  constructor(seed = 1) { this.parts = []; this.rand = createSeededRandom(seed); }
  add(geometry, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], scale = 1, { vary = 0.04, flat = false, shade = 0 } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal'].includes(name)) g.deleteAttribute(name);
    if (flat) g.computeVertexNormals();
    const c = new THREE.Color(color), k = 1 + (this.rand() - 0.5) * 2 * vary, n = g.attributes.position.count, a = new Float32Array(n * 3), box = shade ? (g.computeBoundingBox(), g.boundingBox) : null;
    for (let i = 0; i < n; i++) { const s = k * (box ? 1 - shade * (1 - (g.attributes.position.getY(i) - box.min.y) / (box.max.y - box.min.y)) : 1); a.set([c.r * s, c.g * s, c.b * s], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (Array.isArray(scale)) S.set(...scale); else S.setScalar(scale);
    g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S));
    this.parts.push(g); return this;
  }
  box(w, h, d, color, at, rot, o) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.05, Math.min(w, h, d) * 0.24)), color, at, rot, 1, o); }
  cyl(r0, r1, h, color, at, rot, seg = 12, o) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), color, at, rot, 1, o); }
  ball(r, color, at, scale = 1, detail = 2, o) { return this.add(new THREE.SphereGeometry(r, 8 + detail * 6, 6 + detail * 4), color, at, [0, 0, 0], scale, o); }
  torus(r, t, color, at, rot, arc = Math.PI * 2, seg = 28, o) { return this.add(new THREE.TorusGeometry(r, t, 7, seg, arc), color, at, rot, 1, o); }
  lathe(points, color, at, seg = 20, o) { return this.add(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg), color, at, [0, 0, 0], 1, o); }
  /** A strut from a to b. */
  rod(a, b, r, color, seg = 6) { A.set(...a); B.set(...b).sub(A); const l = B.length(), g = new THREE.CylinderGeometry(r, r, l, seg).applyQuaternion(Q.setFromUnitVectors(UP, B.normalize())); return this.add(g, color, [a[0] + B.x * l / 2, a[1] + B.y * l / 2, a[2] + B.z * l / 2]); }
  /** A disc or stud standing on a dome of radius R, at heading a and elevation e. */
  stud(geometry, color, a, e, R, y0 = 0, o) { const c = Math.cos(e); return this.add(geometry.clone().rotateX(Math.PI / 2 - e).rotateY(a), color, [Math.sin(a) * c * R, y0 + Math.sin(e) * R, Math.cos(a) * c * R], [0, 0, 0], 1, o); }
  /** A radio dish that opens along +Y. */
  dish(R, depth, color, back, at, rot) { const f = [], b = []; for (let i = 0; i <= 10; i++) { const t = i / 10; f.push([R * t, depth * t * t]); b.unshift([R * t, depth * t * t - 0.05 - 0.04 * (1 - t)]); } return this.add(new THREE.LatheGeometry(b.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 32), back, at, rot).add(new THREE.LatheGeometry(f.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 32), color, at, rot).add(new THREE.TorusGeometry(R, 0.035, 6, 36).rotateX(Math.PI / 2).translate(0, depth, 0), back, at, rot); }
  geometry() { return mergeGeometries(this.parts); }
  mesh(material) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = m.receiveShadow = true; return m; }
}

/** Tiling moon dust: craters with raised rims over fine grain, as a brightness map and a normal map. Metres per tile: TILE. */
export const TILE = 15;
export function createRegolith(N = 1024) {
  const rand = createSeededRandom(1969), h = new Float32Array(N * N), tone = new Float32Array(N * N).fill(1);
  for (const [period, amp] of [[5, 0.07], [11, 0.045], [29, 0.026], [71, 0.015], [170, 0.0095], [400, 0.006]]) {
    const g = new Float32Array(period * period); for (let i = 0; i < g.length; i++) g[i] = rand() - 0.5;
    for (let y = 0; y < N; y++) { const v = y / N * period, j = Math.floor(v), fy = v - j, sy = fy * fy * (3 - 2 * fy), r0 = j * period, r1 = ((j + 1) % period) * period;
      for (let x = 0; x < N; x++) { const u = x / N * period, i = Math.floor(u), fx = u - i, sx = fx * fx * (3 - 2 * fx), i1 = (i + 1) % period, a = g[r0 + i] + (g[r0 + i1] - g[r0 + i]) * sx, b = g[r1 + i] + (g[r1 + i1] - g[r1 + i]) * sx, n = a + (b - a) * sy; h[y * N + x] += n * amp * 2; tone[y * N + x] += n * (period < 20 ? 0.34 : 0.2); } }
  }
  for (let c = 0; c < 230; c++) {
    const r = (0.1 + 1.15 * Math.pow(rand(), 5.5)) / TILE * N, cx = rand() * N, cy = rand() * N, deep = r / N * TILE * (0.24 + 0.14 * rand()), e = Math.ceil(r * 2), fresh = rand();
    for (let y = -e; y <= e; y++) for (let x = -e; x <= e; x++) {
      const d = Math.hypot(x, y) / r; if (d > 2) continue;
      const i = (((Math.round(cy) + y) % N + N) % N) * N + ((Math.round(cx) + x) % N + N) % N, rim = Math.exp(-Math.pow((d - 1) / (d < 1 ? 0.2 : 0.38), 2));
      h[i] += deep * ((d < 1 ? (d * d - 1) * 0.95 : 0) + rim * 0.42); tone[i] *= 1 + (d < 1 ? -0.2 * (1 - d) : 0) + rim * 0.2 * fresh;
    }
  }
  const map = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), px = TILE / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) / (2 * px), dz = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) / (2 * px), l = 1 / Math.hypot(dx, dz, 1), t = Math.max(0, Math.min(255, tone[i] * 178));
    map.set([t, t, t, 255], i * 4); nor.set([(-dx * l * 0.5 + 0.5) * 255, (-dz * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255, 255], i * 4);
  }
  const tex = (d) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { map: tex(map), normalMap: tex(nor) };
}
