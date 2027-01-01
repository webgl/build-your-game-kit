// The asteroids: cratered tops on the rules' own height function, lumpy undersides, crystals that wake with a beacon, rover tracks and marker lights.
import * as THREE from 'three';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { BEACON, ISLANDS, LAMPS, PROPS, SOLIDS, TRAIL, TREES, edgeRadius, isleById, topHeight, trailDistance } from '../mechanics/layout.js';
import { INK, enchant } from './light.js';
import { Kit, TILE, createRegolith } from './kit.js';

const TAU = Math.PI * 2, tmp = new THREE.Object3D(), col = new THREE.Color();
const ROCK = { home: '#8b8783', garden: '#8f8580', ruins: '#a19a8e', hill: '#8c7a6f', orchard: '#6f6b6b', light: '#96918a' };
const rockOf = (id) => ROCK[id] ?? '#8d8782';
/** Crystal colours, asteroid by asteroid: [deep, bright]. */
export const CRYSTAL = { home: ['#4fae0c', '#c4ff3a'], garden: ['#c4154f', '#ff5f95'], ruins: ['#c08a3a', '#fff0c0'], hill: ['#b81a10', '#ff6a42'], orchard: ['#c4154f', '#ff5f95'], light: ['#4fae0c', '#c4ff3a'] };
const crystalOf = (id) => CRYSTAL[id] ?? CRYSTAL.home;

function topGeometry(is) {
  const rings = is.big ? 30 : 9, seg = is.big ? 96 : 36, pos = [], colors = [], uv = [], index = [], base = new THREE.Color(rockOf(is.id)), worn = new THREE.Color('#c9c1b4');
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * TAU, t = i / rings, d = edgeRadius(is, a) * t, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d;
    pos.push(x, topHeight(is, x, z), z); uv.push(x / TILE + is.seed * 0.37, z / TILE + is.seed * 0.61);
    col.copy(base).multiplyScalar(0.94 + 0.12 * Math.sin(x * 0.6 + Math.sin(z * 0.5) * 2 + is.seed));
    if (is.big) { const td = trailDistance(x, z); col.lerp(worn, 0.4 * (1 - THREE.MathUtils.smoothstep(td, 0.6, 1.7))); }
    colors.push(col.r, col.g, col.b);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** The rest of the asteroid: half a potato, dented by impacts, that starts exactly at the rim you can stand on. */
function hullGeometry(is) {
  const rows = is.big ? 40 : 20, seg = is.big ? 120 : 44, depth = is.r * (is.big ? 0.8 : 1.15), rand = createSeededRandom(is.seed * 1000), pos = [], colors = [], uv = [], side = [], index = [], base = new THREE.Color(rockOf(is.id));
  const pits = Array.from({ length: is.big ? 26 : 8 }, () => { const a = rand() * TAU, e = 0.16 + rand() * 1.2; return { x: Math.cos(a) * Math.cos(e), y: -Math.sin(e), z: Math.sin(a) * Math.cos(e), r: (is.big ? 0.08 : 0.16) + 0.26 * rand() * rand() }; });
  const lump = (x, y, z) => Math.sin(x * 2.3 + is.seed) * Math.cos(z * 2.1 - is.seed) * 0.5 + Math.sin(y * 3.7 + x * 2.9 + is.seed * 3) * 0.3 + Math.sin(z * 5.3 + y * 4.1 - is.seed) * 0.2;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) {
    const s = i / rows, a = ((j % seg) / seg) * TAU, e = s * Math.PI / 2, dx = Math.cos(a) * Math.cos(e), dy = -Math.sin(e), dz = Math.sin(a) * Math.cos(e), soft = THREE.MathUtils.smoothstep(s, 0.02, 0.28);
    let k = 1 + soft * 0.2 * lump(dx, dy, dz) + (s > 0 ? 0.012 : 0), dark = 1;
    for (const p of pits) { const d = Math.hypot(dx - p.x, dy - p.y, dz - p.z) / p.r; if (d < 1.7) { const rim = Math.exp(-Math.pow((d - 1) / 0.22, 2)); k += THREE.MathUtils.smoothstep(s, 0.0, 0.16) * p.r * ((d < 1 ? (d * d - 1) * 0.42 : 0) + rim * 0.1); dark *= 1 + (d < 1 ? -0.3 * (1 - d) : 0) + 0.14 * rim; } }
    k = Math.min(k, 1.02 + soft * 0.3 * (s > 0.2 ? 1 : 0)); const R = edgeRadius(is, a), rim = topHeight(is, is.x + Math.cos(a) * R * 0.999, is.z + Math.sin(a) * R * 0.999);
    const round = Math.pow(Math.max(0, Math.cos(e)), 0.72), x = is.x + Math.cos(a) * R * round * k, z = is.z + Math.sin(a) * R * round * k, y = rim - depth * Math.pow(Math.sin(e), 1.08) * (i ? k : 1);
    pos.push(x, y, z); const over = R + s * depth * 0.9; uv.push((is.x + Math.cos(a) * over) / TILE + is.seed * 0.37, (is.z + Math.sin(a) * over) / TILE + is.seed * 0.61); // the top's own map, folded over the edge, so craters carry on across the rim...
    side.push((j / seg) * Math.max(1, Math.round(TAU * is.r / TILE)), (y - is.y) / TILE * 1.1, THREE.MathUtils.smoothstep(rim - y, 0.1, 1.9)); // ...then hands over to one wrapped round the side, which never stretches
    col.copy(base).multiplyScalar(dark * (0.92 - 0.38 * s)); colors.push(col.r, col.g, col.b);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uvSide', new THREE.Float32BufferAttribute(side, 3)); g.setIndex(index); g.computeVertexNormals();
  const nor = g.attributes.normal; for (let i = 0; i <= rows; i++) { const p = i * (seg + 1), q = p + seg; const nx = nor.getX(p) + nor.getX(q), ny = nor.getY(p) + nor.getY(q), nz = nor.getZ(p) + nor.getZ(q), l = Math.hypot(nx, ny, nz) || 1; nor.setXYZ(p, nx / l, ny / l, nz / l); nor.setXYZ(q, nx / l, ny / l, nz / l); }
  return g;
}
/** One six-sided crystal, dark at the root and bright at the point, added to a kit. */
function prism(kit, r, h, [deep, bright], at, rot) {
  const steps = 4, a = new THREE.Color(deep), b = new THREE.Color(bright);
  for (let i = 0; i < steps; i++) { const t0 = i / steps, t1 = (i + 1) / steps, y = h * (t0 + t1) / 2, g = new THREE.CylinderGeometry(r * (1 - 0.2 * t1), r * (1 - 0.2 * t0), h / steps, 6, 1, true).translate(0, y, 0); kit.add(g, col.copy(a).multiplyScalar(0.3 + 0.5 * t0).lerp(b, t0 * t0 * 0.8).clone(), at, rot, 1, { flat: true, vary: 0 }); }
  kit.add(new THREE.ConeGeometry(r * 0.8, r * 1.5, 6).translate(0, h + r * 0.75, 0), b, at, rot, 1, { flat: true, vary: 0 }); return kit;
}
function spireGeometry(kind, colors) { // kinds match the three trees they stand in for: tall, broad, slim
  const k = new Kit(40 + kind), set = [[[0, 0, 0.34, 3.0, 0.05, 0.03], [0.32, 0.1, 0.22, 1.9, -0.1, -0.34], [-0.28, 0.2, 0.2, 1.5, 0.3, 0.32], [-0.05, -0.32, 0.18, 1.2, -0.42, 0.06], [0.2, 0.34, 0.13, 0.8, 0.5, -0.3]], [[0, 0, 0.38, 2.2, -0.06, 0.05], [0.36, -0.08, 0.27, 1.75, -0.12, -0.44], [-0.36, 0.05, 0.27, 1.65, 0.1, 0.46], [0.05, 0.36, 0.23, 1.35, 0.5, 0], [0, -0.36, 0.2, 1.0, -0.56, 0.1], [0.3, 0.3, 0.13, 0.7, 0.5, -0.5]], [[0, 0, 0.28, 3.7, -0.03, -0.05], [0.24, 0.14, 0.19, 2.5, 0.12, -0.2], [-0.22, -0.1, 0.17, 1.7, -0.16, 0.28], [0.02, 0.28, 0.13, 0.95, 0.42, 0.04]]][kind];
  for (const [x, z, r, h, rx, rz] of set) prism(k, r, h, colors, [x, -0.12, z], [rx, x * 3, rz]); return k.geometry();
}

export function createIslands(scene) {
  const dust = createRegolith(), stoneOpts = { vertexColors: true, roughness: 0.97, map: dust.map, normalMap: dust.normalMap };
  const ground = enchant(new THREE.MeshStandardMaterial({ ...stoneOpts, normalScale: new THREE.Vector2(1.15, 1.15) })), hull = enchant(new THREE.MeshStandardMaterial({ ...stoneOpts, normalScale: new THREE.Vector2(0.9, 0.9) }));
  const wake = hull.onBeforeCompile; hull.customProgramCacheKey = () => 'space-hull'; hull.onBeforeCompile = (s) => { wake(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 uvSide; varying vec3 vSide;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvSide = uvSide;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSide;').replace('#include <map_fragment>', 'diffuseColor *= mix(texture2D(map, vMapUv), texture2D(map, vSide.xy), vSide.z);')
      .replace('#include <normal_fragment_maps>', `vec3 na = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0, nb = texture2D(normalMap, vSide.xy).xyz * 2.0 - 1.0; na.xy *= normalScale; nb.xy *= normalScale;
        normal = normalize(mix(normalize(tbn * na), normalize(getTangentFrame(-vViewPosition, nonPerturbedNormal, vSide.xy) * nb), vSide.z));`); };
  const rock = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })), glass = { vertexColors: true, roughness: 0.16, metalness: 0.0, flatShading: true };
  const spire = enchant(new THREE.MeshStandardMaterial(glass), { clear: true, glow: 0.5, idle: 0.02, cold: 1 }), shard = enchant(new THREE.MeshStandardMaterial(glass), { bloom: true, glow: 0.55, cold: 0.5 }), marker = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), { glow: 2.0, idle: 0.10, cold: 0.6 }), tread = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));

  for (const is of ISLANDS) {
    const top = new THREE.Mesh(topGeometry(is), ground); top.receiveShadow = true; scene.add(top);
    const under = new THREE.Mesh(hullGeometry(is), hull); under.receiveShadow = under.castShadow = true; scene.add(under);
    // Shards sleep under the dust and push up as the light runs past.
    const rand = createSeededRandom(is.seed * 777), spots = [];
    for (let i = 0, want = is.big ? 520 : 26; i < want; i++) {
      const a = rand() * TAU, d = Math.sqrt(rand()) * (edgeRadius(is, a) - 0.25), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, patch = 0.5 + 0.5 * Math.sin(x * 0.75 + is.seed) * Math.cos(z * 0.68 - is.seed), pick = rand(), size = rand(), turn = rand() * TAU;
      if ((is.big ? trailDistance(x, z) < 1.75 : d < is.r * 0.62) || pick > 0.12 + patch * 0.9) continue;
      if (SOLIDS.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.25) || Math.hypot(x - BEACON.x, z - BEACON.z) < 4.6) continue;
      spots.push([x, z, turn, 0.32 + 0.95 * size * size * (0.4 + patch)]);
    }
    if (spots.length) { const k = new Kit(3), c = crystalOf(is.id); prism(k, 0.1, 0.5, c, [0, -0.05, 0], [0.05, 0, 0.08]); prism(k, 0.07, 0.32, c, [0.1, -0.05, 0.04], [0.1, 1, -0.5]); prism(k, 0.06, 0.26, c, [-0.08, -0.05, 0.05], [0.45, 2, 0.4]);
      const m = new THREE.InstancedMesh(k.geometry(), shard, spots.length); spots.forEach(([x, z, r, s], i) => { tmp.position.set(x, topHeight(is, x, z), z); tmp.rotation.set(0, r, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }); m.computeBoundingSphere(); m.castShadow = false; m.receiveShadow = true; scene.add(m); }
    const mine = TREES.filter((t) => t.isle === is.id);
    for (let kind = 0; kind < 3; kind++) {
      const list = mine.filter((t) => t.kind === kind); if (!list.length) continue;
      const m = new THREE.InstancedMesh(spireGeometry(kind, crystalOf(is.id)), spire, list.length); m.castShadow = m.receiveShadow = true;
      list.forEach((t, i) => { tmp.position.set(t.x, topHeight(is, t.x, t.z), t.z); tmp.rotation.set(0, t.yaw, 0); tmp.scale.setScalar(t.scale * 1.12); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }); m.computeBoundingSphere(); scene.add(m);
    }
  }

  const stone = new THREE.IcosahedronGeometry(1, 2), sp = stone.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), k = 0.84 + 0.2 * Math.sin(x * 3.1 + y * 2.3) * Math.cos(z * 2.7) + 0.09 * Math.sin(x * 7.1 + y * 5.3 + z * 3.7); sp.setXYZ(i, x * k, y * k * 0.78, z * k); }
  const boulder = new Kit(9).add(stone, '#8f8a84', undefined, undefined, 1, { flat: true, shade: 0.3 }).geometry(), rand = createSeededRandom(4242), bars = [], pucks = [], stones = [], crumbs = [];
  // A rover came this way: two lines of tread, and a marker light every couple of metres.
  for (const t of TRAIL) { const is = isleById[t.isle]; let walked = 0;
    for (let i = 0; i < t.pts.length - 1; i++) { const a = t.pts[i], b = t.pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, yaw = Math.atan2(ux, uz);
      for (let d = 0.1; d < len; d += 0.14) for (const side of [-0.46, 0.46]) { if (rand() < 0.07) continue; const x = a.x + ux * d - uz * side, z = a.z + uz * d + ux * side; bars.push([x, topHeight(is, x, z) - 0.012, z, yaw, 1]); }
      for (; walked < len; walked += 2.4) for (const side of [-1.25, 1.25]) { const x = a.x + ux * walked - uz * side, z = a.z + uz * walked + ux * side; if (Math.hypot(x - is.x, z - is.z) > is.r * 0.94 || SOLIDS.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.3) || TRAIL.some((q) => q.isle === t.isle && trailDistance(x, z) < 1.0)) continue; pucks.push([x, topHeight(is, x, z), z, yaw, 1]); }
      walked -= len; } }
  for (const is of ISLANDS) if (!is.big) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + is.seed, d = edgeRadius(is, a) * 0.8, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; pucks.push([x, topHeight(is, x, z), z, a, 1]); }
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 26 : 4); i++) {
    const a = rand() * TAU, d = (0.35 + 0.6 * rand()) * edgeRadius(is, a), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, s = 0.08 + 0.34 * rand() * rand();
    if ((is.big && trailDistance(x, z) < 1.6) || SOLIDS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.5)) continue; stones.push([x, topHeight(is, x, z) + s * 0.2, z, rand() * TAU, s]);
  }
  for (const is of ISLANDS) for (let i = 0, n = Math.round(is.r * 7); i < n; i++) { const a = rand() * TAU, d = edgeRadius(is, a) - 0.02 - 0.3 * rand() * rand(), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, s = 0.05 + 0.13 * rand() * rand(); stones.push([x, topHeight(is, x, z) + s * 0.1, z, rand() * TAU, s]); } // rubble along the rim
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 14 : 5); i++) { const a = rand() * TAU, d = is.r * (1.16 + 0.6 * rand()), s = 0.12 + 1.0 * Math.pow(rand(), 3); crumbs.push([is.x + Math.cos(a) * d, is.y - 1.5 - rand() * is.r * 0.7, is.z + Math.sin(a) * d, rand() * TAU, s, rand() * TAU]); }
  const scatter = (geometry, list, mat, shadow) => { const m = new THREE.InstancedMesh(geometry, mat, list.length); m.receiveShadow = true; m.castShadow = shadow; list.forEach(([x, y, z, r, s], i) => { tmp.position.set(x, y, z); tmp.rotation.set(0, r, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }); m.frustumCulled = false; scene.add(m); return m; };
  scatter(new Kit(8).add(new THREE.BoxGeometry(0.17, 0.02, 0.055), '#57534f', [-0.075, 0.012, 0], [0, 0.55, 0], 1, { vary: 0 }).add(new THREE.BoxGeometry(0.17, 0.02, 0.055), '#57534f', [0.075, 0.012, 0], [0, -0.55, 0], 1, { vary: 0 }).geometry(), bars, tread, false);
  scatter(new Kit(10).cyl(0.1, 0.13, 0.07, INK.black, [0, 0.03, 0], undefined, 10).add(new THREE.SphereGeometry(0.066, 12, 6, 0, TAU, 0, Math.PI / 2), INK.yellow, [0, 0.065, 0], undefined, 1, { vary: 0 }).geometry(), pucks, marker, false);
  scatter(boulder, stones, rock, true); const drift = scatter(boulder, crumbs, rock, false);

  return {
    update(time) { crumbs.forEach(([x, y, z, r, s, ph], i) => { tmp.position.set(x, y + Math.sin(time * 0.35 + ph) * 0.4, z); tmp.rotation.set(time * 0.11 + ph, r + time * 0.08, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); drift.setMatrixAt(i, tmp.matrix); }); drift.instanceMatrix.needsUpdate = true; },
  };
}
