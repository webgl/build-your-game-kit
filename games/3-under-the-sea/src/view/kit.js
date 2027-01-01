// Small modelling kit: coloured, bevelled parts merged into one mesh per prop.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export class Kit {
  constructor(seed = 1) { this.parts = []; this.rand = createSeededRandom(seed); }
  add(geometry, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], scale = 1, { vary = 0.06, flat = false, shade = 0 } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal'].includes(name)) g.deleteAttribute(name);
    if (flat) g.computeVertexNormals();
    const c = new THREE.Color(color), k = 1 + (this.rand() - 0.5) * 2 * vary, n = g.attributes.position.count, a = new Float32Array(n * 3), box = shade ? (g.computeBoundingBox(), g.boundingBox) : null;
    for (let i = 0; i < n; i++) { const s = k * (box ? 1 - shade * (1 - (g.attributes.position.getY(i) - box.min.y) / (box.max.y - box.min.y)) : 1); a.set([c.r * s, c.g * s, c.b * s], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    S.setScalar(1); if (Array.isArray(scale)) S.set(...scale); else S.setScalar(scale);
    g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S));
    this.parts.push(g); return this;
  }
  box(w, h, d, color, at, rot, o) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.05, Math.min(w, h, d) * 0.24)), color, at, rot, 1, o); }
  cyl(r0, r1, h, color, at, rot, seg = 12, o) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), color, at, rot, 1, o); }
  ball(r, color, at, scale = 1, detail = 2, o) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, at, [0, 0, 0], scale, o); }
  lathe(points, color, at, seg = 20, o) { return this.add(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg), color, at, [0, 0, 0], 1, o); }
  geometry() { return mergeGeometries(this.parts); }
  mesh(material) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = m.receiveShadow = true; return m; }
}

/** A tube that changes width along its length: arms, branches, ribs, stalks. `radius` takes 0..1 along the points. */
export function taper(points, radius, segs = 12, radial = 7) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), f = curve.computeFrenetFrames(segs, false), pos = [], nor = [], index = [], at = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= segs + 1; i++) { const t = Math.min(1, i / segs), k = Math.min(i, segs), r = i > segs ? 0 : Math.max(0.001, radius(t)); curve.getPointAt(t, at); if (i > segs) at.addScaledVector(f.tangents[k], radius(1) * 0.8);
    for (let j = 0; j <= radial; j++) { const a = (j / radial) * Math.PI * 2; n.copy(f.normals[k]).multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[k], Math.sin(a)); pos.push(at.x + n.x * r, at.y + n.y * r, at.z + n.z * r); if (i > segs) n.copy(f.tangents[k]); nor.push(n.x, n.y, n.z); } }
  for (let i = 0; i <= segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(index); return g;
}
/** A sheet described by a function of (u, v), both 0..1. `paint` may return a colour for the same point. */
export function sheet(fn, nu, nv, paint) {
  const pos = [], colors = [], index = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...fn(i / nu, j / nv)); if (paint) { const c = paint(i / nu, j / nv); colors.push(c.r, c.g, c.b); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (paint) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
