// The world as plain data. One ground function serves the visible mesh and every ground query.
const TAU = Math.PI * 2;
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const isle = (id, x, y, z, r, seed, o = {}) => ({ id, x, y, z, r, seed, hill: 0, big: r > 5, ...o });

export const ISLANDS = [
  isle('home', 0, 0, 0, 12, 1.3),
  isle('s1', 4.6, 0.7, -17.3, 2.8, 4.1),
  isle('garden', 9, 1.6, -35, 11.5, 2.2),
  isle('ruins', -13, 2.4, -60, 12, 5.7),
  isle('s2', -29.4, 3.7, -70.2, 2.8, 0.4),
  isle('s3', -36.0, 5.0, -79.2, 2.7, 3.3),
  isle('hill', -46.5, 6.2, -96, 13, 7.1, { hill: 2.2 }),
  isle('orchard', -3, -3.4, -147, 13, 9.4),
  isle('s4', 18, -2.2, -160, 2.9, 6.2),
  isle('s5', 28.5, -0.9, -170, 2.7, 8.8),
  isle('light', 47, 0.5, -186, 14.5, 3.9, { hill: 1.6 }),
];
export const isleById = Object.fromEntries(ISLANDS.map((i) => [i.id, i]));
const at = (id, dx, dz) => ({ x: isleById[id].x + dx, z: isleById[id].z + dz });

export function edgeRadius(is, a) {
  return is.r * (1 + 0.075 * Math.sin(a * 3 + is.seed) + 0.045 * Math.sin(a * 5 + is.seed * 2.3) + 0.022 * Math.sin(a * 11 + is.seed * 1.7));
}
export function topHeight(is, x, z) {
  const dx = x - is.x, dz = z - is.z, d = Math.hypot(dx, dz);
  const t = d / edgeRadius(is, Math.atan2(dz, dx));
  const roll = is.big ? 0.16 * Math.sin(x * 0.42 + is.seed) * Math.cos(z * 0.37 - is.seed) + 0.05 * Math.sin(x * 1.1 + z * 0.9) : 0;
  return is.y + is.hill * (1 - smooth(0.05, 0.8, t)) + roll * (1 - smooth(0.7, 1, t)) - 0.28 * smooth(0.86, 1, t);
}
/** Ground under a point: { y, isle, inside } or null over open air. `inside` is metres from the rim. */
export function groundAt(x, z, pad = 0) {
  for (const is of ISLANDS) {
    const dx = x - is.x, dz = z - is.z, d = Math.hypot(dx, dz);
    if (d > is.r * 1.16 + pad) continue;
    const e = edgeRadius(is, Math.atan2(dz, dx)) + pad;
    if (d <= e) return { y: topHeight(is, x, z), isle: is, inside: e - d };
  }
  return null;
}

export const SPAWN = { x: 0.6, z: 7.6, yaw: -0.12 };
export const LAMPS = [
  { ...at('home', 3.4, -5.2), isle: 'home' },
  { ...at('garden', -1.8, -0.6), isle: 'garden' },
  { ...at('ruins', -1.6, -2.6), isle: 'ruins' },
  { ...at('hill', 1.2, -1.4), isle: 'hill' },
  { ...at('orchard', 2.2, 1.0), isle: 'orchard' },
].map((l, i) => ({ ...l, index: i, y: topHeight(isleById[l.isle], l.x, l.z), radius: isleById[l.isle].r * 1.55 }));
export const BEACON = (() => {
  const p = at('light', 1.5, -1.5), yaw = Math.atan2(28.5 - p.x, -170 - p.z); // the door faces the last stepping stone
  const door = { x: p.x + Math.sin(yaw) * 4.1, z: p.z + Math.cos(yaw) * 4.1 };
  return { ...p, y: topHeight(isleById.light, p.x, p.z), yaw, door, height: 17, radius: 26 };
})();

// Drifting shadows: a centre, a swing, a period. `lamp` is the light that dissolves them (5 = the lighthouse).
const shade = (id, dx, dz, ax, az, period, phase, lamp, b = 0.25) => ({ ...at(id, dx, dz), ax, az, period, phase, lamp, b, isle: id });
export const SHADOWS = [
  shade('garden', 4.6, -5.0, 3.2, 1.4, 7.0, 0.2, 1),
  shade('ruins', 3.6, 1.6, 4.6, -3.4, 6.2, 1.1, 2),
  shade('ruins', -6.6, -1.6, 0.8, 4.2, 7.4, 2.6, 2),
  shade('hill', -1.6, 4.4, 4.4, 1.0, 6.4, 0.6, 3),
  shade('hill', 7.4, -1.2, 1.0, 4.4, 7.2, 3.9, 3),
  shade('orchard', -5.0, 4.4, 4.4, 2.6, 6.8, 2.2, 4),
  shade('orchard', 5.6, -3.6, 2.0, 4.0, 5.8, 0.4, 4),
  shade('light', -9.0, -1.6, 1.4, 3.6, 6.6, 1.7, 5),
  shade('light', 1.0, 7.8, 4.4, 1.2, 7.6, 4.4, 5),
];

// Buildings and other solid props. `r` is the collision radius; the view reads the same list.
const prop = (kind, id, dx, dz, r, o = {}) => ({ kind, isle: id, ...at(id, dx, dz), r, yaw: 0, scale: 1, ...o });
export const PROPS = [
  prop('cottage', 'home', -6.2, 1.2, 3.0, { yaw: 0.95 }),
  prop('well', 'home', 6.6, 3.4, 1.0),
  prop('bench', 'home', 5.8, -3.6, 0.8, { yaw: -1.9 }),
  prop('greenhouse', 'garden', 4.8, 3.4, 2.4, { yaw: 0.5 }),
  prop('bench', 'garden', -4.4, -2.6, 0.8, { yaw: 1.1 }),
  prop('pillar', 'ruins', 7.0, 5.9, 0.7, { yaw: 0.2, scale: 1 }),
  prop('pillar', 'ruins', 4.3, 9.0, 0.7, { yaw: 0.9, scale: 1 }),
  prop('column', 'ruins', -5.6, 3.8, 0.6, { scale: 0.9 }),
  prop('column', 'ruins', -1.4, -8.0, 0.6, { scale: 0.55 }),
  prop('column', 'ruins', 4.8, -5.6, 0.6, { scale: 0.72 }),
  prop('column', 'ruins', -8.6, -3.6, 0.6, { scale: 0.4 }),
  prop('windmill', 'hill', -5.6, -5.6, 2.5, { yaw: 0.7 }),
  prop('crate', 'hill', -2.2, -6.6, 0.7, { yaw: 0.4 }),
  prop('bench', 'orchard', 5.6, 2.6, 0.8, { yaw: -1.2 }),
  prop('cart', 'orchard', 7.4, 5.2, 1.3, { yaw: 0.8 }),
  prop('shed', 'light', 8.0, 2.6, 2.0, { yaw: -1.2 }),
  prop('crate', 'light', 5.0, 6.0, 0.7, { yaw: 0.9 }),
];

// The walking line across each island: entry, bend, exit. Drives paving, planting and the demo.
export const TRAIL = [
  { isle: 'home', pts: [[0.6, 8.4], [0.6, 2], [1.8, -4.4], [3.0, -11.4]] },
  { isle: 'garden', pts: [[-3.0, 10.6], [-0.4, 4.0], [-3.4, -1.4], [-7.6, -7.6]] },
  { isle: 'ruins', pts: [[7.6, 9.6], [2.6, 2.6], [-3.2, -1.4], [-10.0, -6.6]] },
  { isle: 'hill', pts: [[5.6, 11.4], [3.4, 4.6], [2.6, -2.8], [8.6, -9.6]] },
  { isle: 'orchard', pts: [[-7.6, 9.6], [-2.6, 4.4], [3.4, -0.6], [10.4, -7.0]] },
  { isle: 'light', pts: [[-10.2, 9.4], [-6.0, 5.6], [-2.0, 1.4]] },
].map((t) => ({ isle: t.isle, pts: t.pts.map(([dx, dz]) => at(t.isle, dx, dz)) }));

export function trailDistance(x, z) {
  let best = 1e9;
  for (const t of TRAIL) for (let i = 0; i < t.pts.length - 1; i++) {
    const a = t.pts[i], b = t.pts[i + 1], ux = b.x - a.x, uz = b.z - a.z;
    const k = Math.min(1, Math.max(0, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz)));
    best = Math.min(best, Math.hypot(x - a.x - ux * k, z - a.z - uz * k));
  }
  return best;
}

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let v = Math.imul(s ^ (s >>> 15), 1 | s); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; }; }
const TREE_COUNT = { home: 5, garden: 6, ruins: 6, hill: 5, orchard: 10, light: 4 };
export const TREES = (() => {
  const out = [], rand = rng(20260);
  for (const [id, n] of Object.entries(TREE_COUNT)) {
    const is = isleById[id];
    for (let made = 0, tries = 0; made < n && tries < 400; tries++) {
      const a = rand() * TAU, d = (0.42 + 0.46 * Math.sqrt(rand())) * edgeRadius(is, a);
      const x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, scale = 0.8 + rand() * 0.55, yaw = rand() * TAU, kind = Math.floor(rand() * 3);
      const clear = (o, m) => Math.hypot(x - o.x, z - o.z) > m;
      if (trailDistance(x, z) < 4.2 || TRAIL.some((t) => !clear(t.pts[0], 6.8)) || !PROPS.every((p) => clear(p, p.r + 2.1)) || !LAMPS.every((l) => clear(l, 4.6))
        || !out.every((t) => clear(t, 3.2)) || !clear(BEACON, 7) || (id === 'home' && z > 5 && Math.abs(x) < 6)) continue;
      out.push({ x, z, scale, yaw, kind, isle: id, r: 0.42 * scale }); made++;
    }
  }
  return out;
})();
export const SOLIDS = [
  ...PROPS, ...TREES, ...LAMPS.map((l) => ({ x: l.x, z: l.z, r: 0.42 })), { x: BEACON.x, z: BEACON.z, r: 3.3 },
];
export const CLOUD_Y = -19;
export { rng };
