import * as THREE from 'three';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { BEACON, ISLANDS, LAMPS, PROPS, SOLIDS, TRAIL, TREES, edgeRadius, isleById, topHeight, trailDistance } from '../mechanics/layout.js';
import { enchant } from './light.js';
import { Kit } from './kit.js';

const TAU = Math.PI * 2, tmp = new THREE.Object3D(), col = new THREE.Color();
export const LEAVES = { home: ['#8fae3c', '#b7c24a'], garden: ['#f29bb0', '#ffc6c4'], ruins: ['#3f9a7c', '#7cc08a'], hill: ['#e8b13c', '#f7d469'], orchard: ['#e0662f', '#f59a3d'], light: ['#4f9a68', '#8cbf6a'] };
const GRASS = { home: '#7fae3e', garden: '#7cb54e', ruins: '#5da565', hill: '#b0ac48', orchard: '#a8a043', light: '#74ad62' };
const grassOf = (id) => GRASS[id] ?? '#7fae50';

function topGeometry(is) {
  const rings = is.big ? 30 : 9, seg = is.big ? 96 : 36, pos = [], colors = [], index = [];
  const grass = new THREE.Color(grassOf(is.id)).multiplyScalar(0.62), dirt = new THREE.Color('#c79a72'), lip = new THREE.Color('#5d6a34');
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * TAU, t = i / rings, d = edgeRadius(is, a) * t, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d;
    pos.push(x, topHeight(is, x, z), z);
    const n = 0.5 + 0.25 * Math.sin(x * 1.3 + Math.sin(z * 0.9) * 2) + 0.25 * Math.sin(z * 1.7 + x * 0.4);
    col.copy(grass).multiplyScalar(0.82 + 0.34 * n);
    if (is.big) { const td = trailDistance(x, z) + 0.28 * Math.sin(x * 2.1) * Math.sin(z * 1.9); col.lerp(dirt, 0.85 * (1 - THREE.MathUtils.smoothstep(td, 0.7, 1.35))); }
    col.lerp(lip, THREE.MathUtils.smoothstep(t, 0.93, 1) * 0.7); colors.push(col.r, col.g, col.b);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
function cliffGeometry(is) {
  const rows = is.big ? 13 : 8, seg = is.big ? 54 : 22, depth = is.big ? is.r * 0.98 : is.r * 1.7, pos = [], colors = [], index = [], rand = createSeededRandom(is.seed * 1000);
  const bands = ['#6c4f58', '#a77c74', '#8a6674', '#c49a86', '#75587a', '#9c7486', '#5d4a72', '#54436a'].map((c) => new THREE.Color(c)), green = new THREE.Color('#66803a');
  for (let i = 0; i <= rows; i++) {
    const s = i / rows, ledge = i === 0 ? 0 : (rand() - 0.5) * 0.1;
    for (let j = 0; j <= seg; j++) {
      const a = ((j % seg) / seg) * TAU, spike = i === rows ? 0.5 : 0.5 + 0.5 * Math.sin(a * 5 + is.seed) * Math.sin(a * 3 - is.seed * 2);
      const wob = i === 0 ? 0 : 0.13 * Math.sin(a * 7 + i * 1.9 + is.seed) + 0.09 * Math.sin(a * 13 - i * 2.7);
      const k = i === 0 ? 1.0 : i === 1 ? 1.018 : i === rows ? 0 : Math.max(0.02, (1 - Math.pow(s, 1.35)) * (0.94 + ledge + wob * (1 - s * 0.4)));
      const d = edgeRadius(is, a) * k, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d;
      const rim = topHeight(is, is.x + Math.cos(a) * edgeRadius(is, a) * 0.999, is.z + Math.sin(a) * edgeRadius(is, a) * 0.999);
      pos.push(x, i === 0 ? rim : rim - 0.1 - depth * Math.pow(s, 1.15) * (0.8 + 0.45 * spike * s), z);
      col.copy(i <= 1 ? green : bands[(i + Math.floor(is.seed)) % bands.length]).multiplyScalar(0.86 + 0.28 * rand()); colors.push(col.r, col.g, col.b);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(index);
  g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
function tuftGeometry() {
  const pos = [], colors = [], nor = [], rand = createSeededRandom(5);
  for (let b = 0; b < 6; b++) {
    const a = rand() * TAU, d = 0.02 + rand() * 0.13, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.17 + rand() * 0.17, w = 0.024 + rand() * 0.014, f = rand() * TAU, wx = Math.cos(f) * w, wz = Math.sin(f) * w, lx = Math.cos(a) * h * 0.42, lz = Math.sin(a) * h * 0.42;
    const v = [[x - wx, 0, z - wz, 0], [x + wx, 0, z + wz, 0], [x + lx * 0.35 + wx * 0.7, h * 0.55, z + lz * 0.35 + wz * 0.7, 0.55], [x + lx * 0.35 - wx * 0.7, h * 0.55, z + lz * 0.35 - wz * 0.7, 0.55], [x + lx, h, z + lz, 1]];
    for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4]) { pos.push(v[i][0], v[i][1], v[i][2]); const s = 0.5 + 0.75 * v[i][3]; colors.push(s, s * (1 + 0.05 * v[i][3]), s * (1 - 0.18 * v[i][3])); nor.push(lx * 0.8, 1, lz * 0.8); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
function treeGeometry(kind, [dark, light]) {
  const kit = new Kit(40 + kind), rand = createSeededRandom(90 + kind), trunk = '#6b4a44';
  const blobs = [[[0, 2.75, 0, 1.12], [0.72, 2.25, 0.3, 0.78], [-0.66, 2.35, -0.28, 0.82]], [[0, 2.5, 0, 1.2], [0.3, 3.35, -0.2, 0.78], [-0.75, 2.1, 0.45, 0.66]], [[0.1, 2.35, 0, 1.0], [0, 3.15, 0.1, 0.82], [-0.1, 3.85, 0, 0.55]]][kind];
  kit.cyl(0.1, 0.2, 1.9, trunk, [0, 0.95, 0], [0.04, 0, 0.05], 7).cyl(0.05, 0.09, 0.9, trunk, [0.33, 1.7, 0.12], [0.2, 0, -0.75], 6).cyl(0.05, 0.08, 0.8, trunk, [-0.3, 1.75, -0.12], [-0.2, 0, 0.75], 6);
  for (const [x, y, z, r] of blobs) kit.ball(r * 0.86, new THREE.Color(dark).multiplyScalar(0.5), [x, y, z], 1, 2);
  const wood = kit.geometry(), pos = [], nor = [], colors = [], a = new THREE.Color(dark).multiplyScalar(0.62), b = new THREE.Color(light), n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Vector3();
  for (const [x, y, z, r] of blobs) for (let i = 0; i < 780 * r * r; i++) { // leaf cards share a sphere's normals, so the crown shades as one soft mass
    const ny = 1 - 2 * rand(), th = rand() * TAU, q = Math.sqrt(1 - ny * ny), rr = r * (0.84 + 0.24 * rand()), size = 0.085 + 0.075 * rand();
    n.set(Math.cos(th) * q, ny, Math.sin(th) * q); c.copy(n).multiplyScalar(rr); c.x += x; c.y += y; c.z += z;
    u.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(); v.crossVectors(n, u).normalize(); u.crossVectors(v, n).addScaledVector(n, 0.45 * (rand() - 0.3)).normalize();
    const p = [[-1, 0], [0, -0.62], [1, 0], [0, 0.62]].map(([s, t]) => [c.x + (u.x * s + v.x * t) * size, c.y + (u.y * s + v.y * t) * size, c.z + (u.z * s + v.z * t) * size]);
    col.copy(a).lerp(b, THREE.MathUtils.clamp(0.5 + 0.42 * n.y + 0.35 * (rand() - 0.5), 0, 1));
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); nor.push(n.x, n.y + 0.25, n.z); colors.push(col.r, col.g, col.b); }
  }
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaf.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return { wood, leaf };
}

export function createIslands(scene) {
  const ground = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  const rock = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, flatShading: true }));
  const blade = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { sway: 0.22, push: true });
  const petal = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), { sway: 0.2, push: true, bloom: true });
  const leafMat = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), { sway: 0.022, clear: true });
  const woodMat = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { clear: true }), paving = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  const tuft = tuftGeometry(), grasses = [];
  const flower = new Kit(3); flower.cyl(0.008, 0.012, 0.34, '#6f8f3a', [0, 0.17, 0], [0, 0, 0], 4); for (let i = 0; i < 5; i++) flower.ball(0.042, '#ffffff', [Math.cos(i * TAU / 5) * 0.052, 0.35, Math.sin(i * TAU / 5) * 0.052], [1, 0.5, 1], 1, { vary: 0 }); flower.ball(0.032, '#ffc24a', [0, 0.365, 0], 1, 1);
  const flowerGeo = flower.geometry();

  for (const is of ISLANDS) {
    const top = new THREE.Mesh(topGeometry(is), ground); top.receiveShadow = true; scene.add(top);
    const cliff = new THREE.Mesh(cliffGeometry(is), rock); cliff.receiveShadow = cliff.castShadow = true; scene.add(cliff);
    const rand = createSeededRandom(is.seed * 777), spots = [], blooms = [], want = Math.round(is.r * is.r * Math.PI * (is.big ? 19 : 24));
    for (let i = 0; i < want; i++) {
      const a = rand() * TAU, d = Math.sqrt(rand()) * (edgeRadius(is, a) - 0.08), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, pick = rand();
      if (is.big && trailDistance(x, z) + 0.28 * Math.sin(x * 2.1) * Math.sin(z * 1.9) < 0.92 + pick * 0.4) continue;
      if (PROPS.some((p) => p.isle === is.id && Math.hypot(x - p.x, z - p.z) < p.r * 0.92) || LAMPS.some((l) => Math.hypot(x - l.x, z - l.z) < 0.62) || Math.hypot(x - BEACON.x, z - BEACON.z) < 3.1) continue;
      const patch = 0.5 + 0.5 * Math.sin(x * 0.7 + is.seed) * Math.cos(z * 0.6 - is.seed);
      spots.push([x, z, rand() * TAU, (0.62 + 0.6 * rand()) * (0.75 + 0.5 * patch), rand()]);
      if (pick > 0.945 - 0.05 * patch) blooms.push([x, z, rand() * TAU, 0.75 + rand() * 0.6, rand()]);
    }
    // A fringe that spills over the rim, so the edge reads as turf and not as a cut.
    for (let i = 0, n = Math.round(is.r * 46); i < n; i++) { const a = rand() * TAU, d = edgeRadius(is, a) - 0.02 - rand() * 0.14; spots.push([is.x + Math.cos(a) * d, is.z + Math.sin(a) * d, 0, 0.8 + rand() * 0.75, rand(), [a, 0.55 + rand() * 1.15]]); }
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    const base = new THREE.Color(grassOf(is.id)), g = new THREE.InstancedMesh(tuft, blade, spots.length);
    spots.forEach(([x, z, r, s, c, lean], i) => { tmp.position.set(x, topHeight(is, x, z) - (lean ? 0.07 : 0.02), z); tmp.rotation.set(0, r, 0); tmp.scale.set(s * 1.25, s, s * 1.25); tmp.updateMatrix(); if (lean) { tmp.rotation.set(0, -lean[0], 0); tmp.rotation.z = -lean[1]; tmp.updateMatrix(); } g.setMatrixAt(i, tmp.matrix); g.setColorAt(i, col.copy(base).offsetHSL((c - 0.5) * 0.035, 0, (c - 0.5) * 0.09)); });
    g.receiveShadow = true; g.computeBoundingSphere(); scene.add(g); grasses.push({ mesh: g, n: spots.length, is });
    if (blooms.length) {
      const hues = { home: ['#fff3d6', '#ffd166'], garden: ['#ff7f9f', '#ffe1ea'], ruins: ['#b9a3ff', '#fff3d6'], hill: ['#ff8a4a', '#fff0b8'], orchard: ['#ffd166', '#ff9f6e'], light: ['#ffffff', '#9fc7ff'] }[is.id] ?? ['#fff3d6', '#ffc6c4'];
      const f = new THREE.InstancedMesh(flowerGeo, petal, blooms.length);
      blooms.forEach(([x, z, r, s, c], i) => { tmp.position.set(x, topHeight(is, x, z), z); tmp.rotation.set(0.1, r, 0.1); tmp.scale.setScalar(s * 1.25); tmp.updateMatrix(); f.setMatrixAt(i, tmp.matrix); f.setColorAt(i, col.set(hues[c > 0.5 ? 1 : 0])); });
      f.computeBoundingSphere(); scene.add(f);
    }
    const mine = TREES.filter((t) => t.isle === is.id);
    for (let kind = 0; kind < 3; kind++) {
      const list = mine.filter((t) => t.kind === kind); if (!list.length) continue;
      const geo = treeGeometry(kind, LEAVES[is.id]);
      for (const [geometry, mat] of [[geo.wood, woodMat], [geo.leaf, leafMat]]) {
        const m = new THREE.InstancedMesh(geometry, mat, list.length); m.castShadow = m.receiveShadow = true;
        list.forEach((t, i) => { tmp.position.set(t.x, topHeight(is, t.x, t.z) - 0.05, t.z); tmp.rotation.set(0, t.yaw, 0); tmp.scale.setScalar(t.scale * 1.22); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
        m.computeBoundingSphere(); scene.add(m);
      }
    }
  }

  // Paving along each trail, loose rocks on the grass, and crumbs of island adrift in the air.
  const slab = new Kit(8); const cut = new THREE.CylinderGeometry(0.44, 0.48, 0.1, 9, 1), cp = cut.attributes.position; for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)), q = 1 + 0.13 * Math.sin(a * 2 + 1) + 0.08 * Math.sin(a * 3); cp.setX(i, cp.getX(i) * q); cp.setZ(i, cp.getZ(i) * q * 0.86); } slab.add(cut, '#d3b098', [0, 0, 0], [0, 0, 0], 1, { flat: true });
  const stone = new THREE.IcosahedronGeometry(1, 1), sp = stone.attributes.position; for (let i = 0; i < sp.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(sp.getX(i) * 7.1 + sp.getY(i) * 5.3 + sp.getZ(i) * 3.7)); sp.setXYZ(i, sp.getX(i) * k, sp.getY(i) * k * 0.8, sp.getZ(i) * k); }
  const boulder = new Kit(9).add(stone, '#a8848c', undefined, undefined, 1, { flat: true, shade: 0.35 }).geometry();
  const slabs = [], stones = [], crumbs = [], rand = createSeededRandom(4242);
  for (const t of TRAIL) for (let i = 0; i < t.pts.length - 1; i++) {
    const a = t.pts[i], b = t.pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 0.35; d < len; d += 0.82) for (const side of [-0.42, 0.42]) { if (rand() < 0.16) continue; const k = d / len, nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len, o = side + (rand() - 0.5) * 0.3, x = a.x + (b.x - a.x) * k + nx * o, z = a.z + (b.z - a.z) * k + nz * o; slabs.push([x, topHeight(isleById[t.isle], x, z) - 0.015, z, rand() * TAU, 0.78 + rand() * 0.4, 1]); }
  }
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 15 : 3); i++) {
    const a = rand() * TAU, d = (0.55 + 0.42 * rand()) * edgeRadius(is, a), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, s = 0.12 + 0.3 * rand() * rand();
    if ((is.big && trailDistance(x, z) < 1.6) || SOLIDS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.5)) continue; stones.push([x, topHeight(is, x, z) + s * 0.2, z, rand() * TAU, s, 1]);
  }
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 9 : 3); i++) { const a = rand() * TAU, d = is.r * (1.12 + 0.55 * rand()), s = 0.16 + 0.7 * rand() * rand(); crumbs.push([is.x + Math.cos(a) * d, is.y - 1.5 - rand() * is.r * 0.7, is.z + Math.sin(a) * d, rand() * TAU, s, rand() * TAU]); }
  const scatter = (geometry, list, mat, shadow) => { const m = new THREE.InstancedMesh(geometry, mat, list.length); m.receiveShadow = true; m.castShadow = shadow; list.forEach(([x, y, z, r, s], i) => { tmp.position.set(x, y, z); tmp.rotation.set(0, r, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }); m.computeBoundingSphere(); m.frustumCulled = false; scene.add(m); return m; };
  scatter(slab.geometry(), slabs, paving, false); scatter(boulder, stones, rock, true); const drift = scatter(boulder, crumbs, rock, false);

  return {
    update(time, camera) {
      for (const { mesh, n, is } of grasses) { const d = Math.max(0, Math.hypot(camera.position.x - is.x, camera.position.z - is.z) - is.r); mesh.count = Math.round(n * THREE.MathUtils.clamp(1.25 - d / 60, 0.22, 1)); }
      crumbs.forEach(([x, y, z, r, s, ph], i) => { tmp.position.set(x, y + Math.sin(time * 0.5 + ph) * 0.35, z); tmp.rotation.set(Math.sin(time * 0.13 + ph), r + time * 0.06, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); drift.setMatrixAt(i, tmp.matrix); }); drift.instanceMatrix.needsUpdate = true;
    },
  };
}
