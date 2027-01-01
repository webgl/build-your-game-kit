// The reefs: sand tops that match the ground function exactly, standing on rock pillars that rise from the sea bed, grown over with coral.
import * as THREE from 'three';
import { createSeededRandom } from '../vendor/a3game/engine/visual-kit.js';
import { BEACON, CLOUD_Y, ISLANDS, LAMPS, PROPS, SOLIDS, TRAIL, TREES, edgeRadius, isleById, topHeight, trailDistance } from '../mechanics/layout.js';
import { REEF, enchant } from './light.js';
import { Kit, sheet, taper } from './kit.js';

const TAU = Math.PI * 2, tmp = new THREE.Object3D(), col = new THREE.Color(), white = new THREE.Color('#ffffff');
const paletteOf = (id) => (REEF[id] ?? { s1: REEF.home, s2: REEF.ruins, s3: REEF.hill, s4: REEF.orchard, s5: REEF.light }[id]).coral;

function topGeometry(is) {
  const rings = is.big ? 34 : 10, seg = is.big ? 110 : 40, pos = [], colors = [], index = [], [c0, c1] = paletteOf(is.id);
  const sand = new THREE.Color('#b58f80'), dune = new THREE.Color('#7e6266'), path = new THREE.Color('#dcb09c'), crust = new THREE.Color(c0), crust2 = new THREE.Color(c1);
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * TAU, t = i / rings, d = edgeRadius(is, a) * t, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d;
    pos.push(x, topHeight(is, x, z), z);
    const n = 0.5 + 0.25 * Math.sin(x * 0.8 + Math.sin(z * 0.7) * 2) + 0.25 * Math.sin(z * 1.1 + x * 0.4);
    col.copy(dune).lerp(sand, n);
    if (is.big) col.lerp(path, 0.7 * (1 - THREE.MathUtils.smoothstep(trailDistance(x, z) + 0.3 * Math.sin(x * 1.6) * Math.sin(z * 1.4), 0.6, 1.8)));
    const e = THREE.MathUtils.smoothstep(t + 0.05 * Math.sin(a * 17 + is.seed) + 0.03 * Math.sin(a * 41), 0.86, 0.99); col.lerp(n > 0.5 ? crust : crust2, e * 0.8); colors.push(col.r, col.g, col.b);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const waist = (is, s) => { const S = THREE.MathUtils.smoothstep; return 1.02 - (is.big ? 0.44 : 0.36) * S(s, 0.03, 0.5) + (is.big ? 0.3 : 0.75) * S(s, 0.62, 1); };
function pillarGeometry(is) {
  const rows = is.big ? 24 : 18, seg = is.big ? 60 : 26, foot = CLOUD_Y - 4, pos = [], colors = [], index = [], rand = createSeededRandom(is.seed * 1000), [c0, c1, c2] = paletteOf(is.id);
  const rock = ['#5a4a66', '#3f5570', '#6a5870', '#4a4468'].map((c) => new THREE.Color(c)), crust = [c0, c1, c2].map((c) => new THREE.Color(c));
  for (let i = 0; i <= rows; i++) {
    const s = Math.pow(i / rows, 1.25), shelf = i < 2 ? 0 : 0.07 * Math.sin(i * 2.3 + is.seed) + (rand() - 0.5) * 0.05;
    for (let j = 0; j <= seg; j++) {
      const a = ((j % seg) / seg) * TAU, rim = edgeRadius(is, a), wob = i < 2 ? 0 : 0.07 * Math.sin(a * 6 + i * 1.3 + is.seed) + 0.05 * Math.sin(a * 11 - i * 2.1);
      const k = i === 0 ? 1 : i === 1 ? 1.03 : waist(is, s) + shelf + wob, x = is.x + Math.cos(a) * rim * k, z = is.z + Math.sin(a) * rim * k, y0 = topHeight(is, is.x + Math.cos(a) * rim * 0.999, is.z + Math.sin(a) * rim * 0.999);
      pos.push(x, i === 0 ? y0 : y0 - 0.12 - (y0 - 0.12 - foot) * s, z);
      const grown = Math.max(0, 0.95 - s * 2.6) * (0.5 + 0.5 * Math.sin(a * 9 + i * 1.7 + is.seed)); col.copy(rock[(i + j) % 4]).multiplyScalar(0.75 + 0.4 * rand()).lerp(crust[Math.floor((a / TAU) * 7 + i) % 3], i < 2 ? 0.75 : grown * 0.75); colors.push(col.r, col.g, col.b);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(index);
  g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}

// Small growths, drawn in grey so each copy can take its own colour.
const GROW = {
  anemone() { const k = new Kit(1), r = createSeededRandom(5); k.cyl(0.13, 0.17, 0.12, '#8a8a8a', [0, 0.05, 0], undefined, 8); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.035 + 0.009 * i, h = 0.3 + r() * 0.18, ox = Math.cos(a), oz = Math.sin(a); k.add(taper([[ox * q, 0.08, oz * q], [ox * q * 2, h * 0.6, oz * q * 2], [ox * q * 3.1, h, oz * q * 3.1]], (t) => 0.026 - 0.008 * t, 4, 4), '#d8d8d8', undefined, undefined, 1, { shade: 0.55 }).ball(0.034, '#ffffff', [ox * q * 3.2, h + 0.01, oz * q * 3.2], 1, 0); } return k.geometry(); },
  finger() { const k = new Kit(2), r = createSeededRandom(8); for (let i = 0; i < 8; i++) { const a = i * 2.4, q = 0.02 + 0.017 * i, h = 0.2 + r() * 0.3, ox = Math.cos(a), oz = Math.sin(a); k.add(taper([[ox * q, 0, oz * q], [ox * q * 1.7, h * 0.55, oz * q * 1.7], [ox * q * 2.1, h, oz * q * 2.1]], (t) => 0.036 + 0.022 * t * t, 3, 6), '#e6e6e6', undefined, undefined, 1, { shade: 0.6 }); } return k.geometry(); },
  brain() { const k = new Kit(3); for (const [x, z, s] of [[0, 0, 0.2], [0.21, 0.07, 0.13], [-0.13, 0.17, 0.14], [0.04, -0.2, 0.11]]) { const g = new THREE.SphereGeometry(s, 22, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 + 0.07 * Math.sin(p.getX(i) / s * 9 + Math.sin(p.getZ(i) / s * 6) * 2.4) ; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * 0.8, p.getZ(i) * q); } g.computeVertexNormals(); k.add(g, '#cfcfcf', [x, s * 0.35, z], undefined, 1, { shade: 0.5 }); } return k.geometry(); },
  tube() { const k = new Kit(4), r = createSeededRandom(12); for (let i = 0; i < 5; i++) { const a = i * 2.5, q = 0.05 + 0.03 * i, h = 0.28 + r() * 0.34, x = Math.cos(a) * q, z = Math.sin(a) * q; k.lathe([[0.045, 0], [0.06, h * 0.6], [0.078, h], [0.058, h + 0.012], [0.04, h - 0.09]], '#e0e0e0', [x, 0, z], 12, { shade: 0.6 }).cyl(0.045, 0.045, 0.01, '#262626', [x, h - 0.07, z], undefined, 7); } return k.geometry(); },
  polyp() { const k = new Kit(5); k.add(taper([[0, 0, 0], [0.02, 0.16, 0], [0, 0.32, 0]], () => 0.013, 3, 4), '#7a8a8a'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, x = Math.cos(a), z = Math.sin(a); k.add(taper([[x * 0.02, 0.32, z * 0.02], [x * 0.08, 0.37, z * 0.08], [x * 0.15, 0.35, z * 0.15]], (t) => 0.022 - 0.012 * t, 3, 4), '#ffffff', undefined, undefined, 1, { vary: 0 }); } k.ball(0.04, '#ffffff', [0, 0.36, 0], 1, 1); return k.geometry(); },
};

// The big corals. They stand exactly where the rules keep a solid trunk.
function coralGeometry(kind, pal) {
  const k = new Kit(40 + kind), rand = createSeededRandom(90 + kind), [a, b, c] = [pal[kind % 3], pal[(kind + 1) % 3], pal[(kind + 2) % 3]].map((v) => new THREE.Color(v)), mixc = (t) => a.clone().multiplyScalar(0.42).lerp(b, t), v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  if (kind === 0) { // staghorn
    const grow = (p, d, len, r, depth) => { const e = p.clone().addScaledVector(d, len), m = p.clone().lerp(e, 0.5).add(v.set(rand() - 0.5, 0, rand() - 0.5).multiplyScalar(len * 0.22)), t = 1 - depth / 4; k.add(taper([p.toArray(), m.toArray(), e.toArray()], (q) => r * (1 - 0.3 * q), 4, 7), mixc(t * 0.8)); if (!depth) { k.ball(r * 1.15, b.clone().lerp(white, 0.35), e.toArray(), 1, 1); return; }
      const n = depth > 2 ? 4 : 3, o = rand() * TAU; for (let i = 0; i < n; i++) { const th = o + (i / n) * TAU, sp = 0.62 + rand() * 0.3; const nd = d.clone().multiplyScalar(0.8).add(v.set(Math.cos(th) * sp, 0.36, Math.sin(th) * sp)).normalize(); grow(e, nd, len * (0.7 + rand() * 0.16), r * 0.68, depth - 1); } };
    grow(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0.05, 1, 0).normalize(), 1.05, 0.23, 3); k.cyl(0.26, 0.42, 0.3, a.clone().multiplyScalar(0.4), [0, 0.08, 0], undefined, 9, { flat: true });
  } else if (kind === 1) { // sea fan, flat as a hand
    const grow = (x, y, th, len, r, depth) => { const nx = x + Math.sin(th) * len, ny = y + Math.cos(th) * len, bow = (nx * nx) * 0.07; k.add(taper([[x, y, x * x * 0.07], [(x + nx) / 2 + 0.03 * Math.cos(th), (y + ny) / 2, bow * 0.6], [nx, ny, bow]], (q) => r * (1 - 0.22 * q), 2, 4), mixc(1 - depth / 7)); if (!depth) { k.ball(r * 1.6, c, [nx, ny, bow], 1, 0); return; } const s = 0.24 + rand() * 0.16; grow(nx, ny, th - s, len * (0.83 + rand() * 0.1), r * 0.76, depth - 1); grow(nx, ny, th + s, len * (0.83 + rand() * 0.1), r * 0.76, depth - 1); };
    k.cyl(0.13, 0.36, 0.3, a.clone().multiplyScalar(0.45), [0, 0.08, 0], undefined, 9, { flat: true }); grow(0, 0.1, 0, 0.75, 0.12, 7); grow(0, 0.55, 0.75, 0.56, 0.08, 6); grow(0, 0.55, -0.75, 0.56, 0.08, 6);
  } else { // table coral
    k.add(taper([[0, -0.1, 0], [0.1, 0.9, 0.05], [-0.05, 2.0, 0], [0.02, 3.1, 0]], (t) => 0.27 - 0.13 * t, 10, 9), mixc(0.1));
    for (const [y, R, x, z, w] of [[1.45, 1.28, 0.5, 0.2, 0], [2.25, 1.55, -0.4, -0.12, 2], [3.02, 1.12, 0.16, 0.12, 4]]) { const f = (u, q) => { const th = q * TAU, e = 1 + 0.07 * Math.sin(th * 7 + w) + 0.04 * Math.sin(th * 16); return [x + Math.cos(th) * R * u * e, y + 0.24 * u * u + 0.05 * Math.sin(th * 7 + w) * u * u, z + Math.sin(th) * R * u * e]; };
      const g = sheet((q, u) => f(u, q), 48, 6), under = sheet((u, q) => { const p = f(u, q); p[1] -= 0.09 * (1 - u) + 0.03; return p; }, 6, 48); k.add(g, mixc(0.75), undefined, undefined, 1, { vary: 0.03 }).add(under, mixc(0.12), undefined, undefined, 1, { vary: 0.03 }); for (let i = 0; i < 26; i++) { const p = f(1, i / 26); k.ball(0.05, b.clone().lerp(white, 0.4), p, [1, 0.8, 1], 1); } }
    k.cyl(0.3, 0.42, 0.25, mixc(0.1), [0, 0.05, 0], undefined, 9, { flat: true });
  }
  return k.geometry();
}

export function createIslands(scene) {
  const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
  const ground = enchant(std({ roughness: 0.95 }), { sand: true, glow: 0.1, net: 0.62 }), rock = enchant(std({ flatShading: true }), { glow: 0.2 });
  const soft = enchant(std({ roughness: 0.6 }), { sway: 0.3, push: true, glow: 0.42 }), hard = enchant(std({ roughness: 0.7 }), { push: true, glow: 0.36 }), polypMat = enchant(std({ roughness: 0.5 }), { sway: 0.3, push: true, bloom: true, glow: 1.15 });
  const coral = enchant(std({ roughness: 0.62, side: THREE.DoubleSide }), { sway: 0.012, clear: true, glow: 0.34 }), shell = enchant(std({ roughness: 0.38, side: THREE.DoubleSide }), { glow: 0.16 });
  const grown = Object.fromEntries(Object.entries(GROW).map(([k, f]) => [k, f()])), lod = [];

  for (const is of ISLANDS) {
    const top = new THREE.Mesh(topGeometry(is), ground); top.receiveShadow = true; scene.add(top);
    const pillar = new THREE.Mesh(pillarGeometry(is), rock); pillar.receiveShadow = pillar.castShadow = true; scene.add(pillar);
    const rand = createSeededRandom(is.seed * 777), pal = paletteOf(is.id), lists = { anemone: [], finger: [], brain: [], tube: [], polyp: [] }, kinds = ['anemone', 'finger', 'brain', 'tube'];
    const want = Math.round(is.r * is.r * Math.PI * (is.big ? 3.4 : 5));
    for (let i = 0; i < want; i++) {
      const a = rand() * TAU, e = edgeRadius(is, a), d = Math.pow(rand(), 0.42) * (e - 0.12), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, pick = rand(), size = rand(), hue = rand(), turn = rand() * TAU, which = rand();
      const td = is.big ? trailDistance(x, z) : 3; if (td < 1.15 + pick * 0.5) continue;
      if (!is.big && d < is.r * 0.55 && pick > 0.25) continue;
      if (PROPS.some((p) => p.isle === is.id && Math.hypot(x - p.x, z - p.z) < p.r * 0.95) || LAMPS.some((l) => Math.hypot(x - l.x, z - l.z) < 0.95) || Math.hypot(x - BEACON.x, z - BEACON.z) < 3.4) continue;
      const patch = 0.5 + 0.5 * Math.sin(x * 0.62 + is.seed) * Math.cos(z * 0.55 - is.seed), rim = d / e; if (pick > 0.3 + 0.6 * patch + 0.35 * Math.max(0, rim - 0.7) * 3) continue;
      const zone = 0.5 + 0.5 * Math.sin(x * 0.45 - z * 0.38 + is.seed * 3), kind = kinds[Math.min(3, Math.floor(((zone * 0.7 + which * 0.3)) * 4))], s = (0.75 + 0.95 * size) * (0.8 + 0.35 * Math.min(1, (td - 1) / 3)) * (is.big ? 1.12 : 0.95);
      if (which > 0.72 && td < 5.5) lists.polyp.push([x, z, turn, 0.9 + size * 0.9, hue]); else lists[kind].push([x, z, turn, s, hue]);
    }
    for (const [kind, list] of Object.entries(lists)) {
      if (!list.length) continue; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      const m = new THREE.InstancedMesh(grown[kind], kind === 'polyp' ? polypMat : kind === 'anemone' ? soft : hard, list.length);
      list.forEach(([x, z, r, s, h], i) => { tmp.position.set(x, topHeight(is, x, z) - 0.03, z); tmp.rotation.set(0, r, 0); tmp.scale.set(s, s, s); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); col.set(kind === 'polyp' ? (h > 0.45 ? REEF[is.big ? is.id : 'light'].lamp : pal[1]) : pal[Math.floor(h * 3) % 3]).offsetHSL((h - 0.5) * 0.05, 0, 0); m.setColorAt(i, col); });
      m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 1; scene.add(m); if (list.length > 60) lod.push({ m, n: list.length, is });
    }
    const mine = TREES.filter((t) => t.isle === is.id);
    for (let kind = 0; kind < 3; kind++) {
      const list = mine.filter((t) => t.kind === kind); if (!list.length) continue;
      const m = new THREE.InstancedMesh(coralGeometry(kind, pal), coral, list.length); m.castShadow = m.receiveShadow = true;
      list.forEach((t, i) => { tmp.position.set(t.x, topHeight(is, t.x, t.z) - 0.05, t.z); tmp.rotation.set(0, t.yaw, 0); tmp.scale.setScalar(t.scale * 1.12); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
      m.computeBoundingSphere(); scene.add(m);
    }
  }

  // Scallop shells mark each path, pressed into the sand. Starfish, urchins and stones lie about.
  const pave = sheet((u, v) => { const th = (v - 0.5) * 2.7, rib = Math.cos(v * Math.PI * 20), r = u * 0.47 * (1 + 0.035 * rib * u), dome = 0.075 * Math.sin(Math.min(1, u * 1.02) * Math.PI * 0.82); return [Math.sin(th) * r, dome + 0.013 * rib * u * (1.15 - u) * 3 + 0.004, 0.22 - Math.cos(th) * r]; }, 8, 80, (u, v) => col.set('#ffffff').multiplyScalar((0.72 + 0.28 * Math.sin(u * 16) * 0.35 + 0.2 * Math.cos(v * Math.PI * 20) * u) * (0.7 + 0.3 * u)).clone());
  { const n = pave.attributes.normal; if (n.getY(400) < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  const star = new Kit(14); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; star.add(taper([[0, 0.05, 0], [Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17], [Math.cos(a) * 0.36, 0.02, Math.sin(a) * 0.36]], (t) => 0.085 - 0.06 * t, 5, 6), '#ffffff', undefined, undefined, 1, { vary: 0.02 }); for (let j = 1; j < 5; j++) star.ball(0.014, '#ffe9c0', [Math.cos(a) * j * 0.075, 0.13 - j * 0.017, Math.sin(a) * j * 0.075], 1, 0); }
  const urchin = new Kit(15); urchin.ball(0.13, '#2a1846', [0, 0.1, 0], 1, 2); for (let i = 0; i < 46; i++) { const y = 1 - (i / 46) * 1.35, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); urchin.add(taper([d.clone().multiplyScalar(0.1).toArray(), d.clone().multiplyScalar(0.2).toArray(), d.clone().multiplyScalar(0.33).toArray()], (t) => 0.011 * (1 - t) + 0.001, 2, 3), i % 2 ? '#7a3cc0' : '#4a2480', [0, 0.1, 0]); }
  const stone = new THREE.IcosahedronGeometry(1, 2), sp = stone.attributes.position; for (let i = 0; i < sp.count; i++) { const k = 0.86 + 0.24 * Math.abs(Math.sin(sp.getX(i) * 3.1 + sp.getY(i) * 2.3 + sp.getZ(i) * 2.7)); sp.setXYZ(i, sp.getX(i) * k, sp.getY(i) * k * 0.72, sp.getZ(i) * k); }
  const boulder = new Kit(9).add(stone, '#6f6480', undefined, undefined, 1, { flat: true, shade: 0.35 }).geometry(), shells = [], stars = [], urchins = [], stones = [], shelves = [], rand = createSeededRandom(4242);
  for (const t of TRAIL) { let s = 0; for (let i = 0; i < t.pts.length - 1; i++) { const a = t.pts[i], b = t.pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
    for (let d = 0.3; d < len; d += 0.74) { s++; const k = d / len, nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len, o = (s % 2 ? 0.4 : -0.4) + (rand() - 0.5) * 0.22, x = a.x + (b.x - a.x) * k + nx * o, z = a.z + (b.z - a.z) * k + nz * o; shells.push([x, topHeight(isleById[t.isle], x, z) - 0.01, z, yaw + (rand() - 0.5) * 1.5 + (rand() < 0.3 ? Math.PI : 0), 0.72 + rand() * 0.4, ['#ffd9c2', '#ffb9b0', '#fff0dc', '#e9b7e0'][Math.floor(rand() * 4)]]); } } }
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 34 : 5); i++) {
    const a = rand() * TAU, d = (0.35 + 0.6 * rand()) * edgeRadius(is, a), x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, s = rand(), w = rand();
    if ((is.big && trailDistance(x, z) < 1.45) || SOLIDS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.5)) continue; const y = topHeight(is, x, z);
    if (w < 0.4) stars.push([x, y, z, rand() * TAU, 0.8 + s * 0.9, ['#ff7a3c', '#ffcf4a', '#ff4f86', '#5fe0ff'][Math.floor(s * 4)]]); else if (w < 0.62) urchins.push([x, y, z, rand() * TAU, 0.8 + s * 0.7, '#ffffff']); else stones.push([x, y, z, rand() * TAU, 0.14 + 0.34 * s * s, '#ffffff']);
  }
  // Plate corals step down the sides of every pillar, below the edge a diver can stand on.
  const plate = new Kit(16); { const f = (u, v) => { const th = (v - 0.5) * 3.5, r = u * (1 + 0.08 * Math.sin(v * 25)); return [Math.cos(th) * r, 0.16 * u * u, Math.sin(th) * r]; }; plate.add(sheet((v, u) => f(u, v), 30, 4), '#ffffff', undefined, undefined, 1, { vary: 0 }).add(sheet((u, v) => { const p = f(u, v); p[1] -= 0.2 * (1 - u) + 0.05; return p; }, 4, 30), '#6a6a6a', undefined, undefined, 1, { vary: 0 }); }
  for (const is of ISLANDS) for (let i = 0; i < (is.big ? 26 : 7); i++) { const a = rand() * TAU, s = 0.07 + 0.4 * rand(), y = is.y - s * (is.y - CLOUD_Y), size = (is.big ? 0.9 : 0.5) + rand() * (is.big ? 1.7 : 0.6), d = edgeRadius(is, a) * waist(is, s) * 0.95 - size * 0.25; if (d + size > edgeRadius(is, a) * 1.12) continue; shelves.push([is.x + Math.cos(a) * d, y, is.z + Math.sin(a) * d, -a, size, paletteOf(is.id)[i % 3]]); }
  const scatter = (geometry, list, mat, shadow) => { const m = new THREE.InstancedMesh(geometry, mat, list.length); m.receiveShadow = true; m.castShadow = shadow; list.forEach(([x, y, z, r, s, c], i) => { tmp.position.set(x, y, z); tmp.rotation.set(0, r, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); m.setColorAt(i, col.set(c)); }); m.frustumCulled = false; scene.add(m); return m; };
  scatter(pave, shells, shell, false); scatter(star.geometry(), stars, hard, false); scatter(urchin.geometry(), urchins, hard, false); scatter(boulder, stones, rock, true); scatter(plate.geometry(), shelves, coral, false);

  return { update(time, camera) { for (const { m, n, is } of lod) { const d = Math.max(0, Math.hypot(camera.position.x - is.x, camera.position.z - is.z) - is.r); m.count = Math.round(n * THREE.MathUtils.clamp(1.3 - d / 70, 0.3, 1)); } } };
}
