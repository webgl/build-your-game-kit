// The outpost: habitat, bio-dome, rover, dishes, monoliths, and a rocket where the lighthouse stood. Lit panes are their own mesh per asteroid, so they wake with the beacon.
import * as THREE from 'three';
import { BEACON, PROPS, isleById, topHeight } from '../mechanics/layout.js';
import { INK, enchant } from './light.js';
import { Kit } from './kit.js';
import { halo, jet } from './glow.js';
import { A3GameTrailRibbon } from '../vendor/a3game/engine/vfx-kit.js';

const { yellow: YEL, hull: HULL, panel: PANEL, dark: DARK, black: BLACK, gold: GOLD } = INK, WARM = '#ffd98a', TAU = Math.PI * 2;
const hatch = (k, at, r, yaw = 0) => { const s = Math.sin(yaw), c = Math.cos(yaw), out = (d) => [at[0] + s * d, at[1], at[2] + c * d]; k.add(new THREE.CylinderGeometry(r, r, 0.12, 24).rotateX(Math.PI / 2).rotateY(yaw), DARK, at).add(new THREE.TorusGeometry(r, 0.07, 8, 28).rotateY(yaw), YEL, out(0.05)).add(new THREE.TorusGeometry(r * 0.32, 0.03, 6, 16).rotateY(yaw), PANEL, out(0.1)); };

const BUILD = {
  cottage(k, w) { // habitat dome with an airlock
    k.cyl(2.42, 2.56, 0.46, DARK, [0, 0.17, 0], undefined, 28).cyl(2.36, 2.4, 0.16, YEL, [0, 0.47, 0], undefined, 28).add(new THREE.SphereGeometry(2.26, 36, 16, 0, TAU, 0, Math.PI / 2), HULL, [0, 0.52, 0], undefined, 1, { vary: 0, shade: 0.12 });
    for (let i = 0; i < 6; i++) k.torus(2.27, 0.045, PANEL, [0, 0.52, 0], [0, i * Math.PI / 6, 0], Math.PI, 30);
    k.torus(1.6, 0.045, PANEL, [0, 2.12, 0], [Math.PI / 2, 0, 0]).cyl(0.62, 0.7, 0.2, DARK, [0, 2.78, 0], undefined, 18).cyl(0.03, 0.03, 1.3, PANEL, [0.2, 3.4, 0], undefined, 6).ball(0.08, YEL, [0.2, 4.08, 0]).dish(0.42, 0.16, HULL, DARK, [-0.22, 3.1, 0], [0.7, 0.4, 0]);
    k.add(new THREE.CylinderGeometry(0.88, 0.88, 1.5, 24).rotateX(Math.PI / 2), HULL, [0, 1.0, 2.1]).torus(0.88, 0.07, DARK, [0, 1.0, 2.35]).box(1.5, 0.2, 0.7, DARK, [0, 0.1, 2.75]); hatch(k, [0, 1.0, 2.86], 0.66);
    for (const a of [-0.95, 0.95, 1.75, -1.75, 2.6, 3.7]) { w.stud(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 20), WARM, a, 0.42, 2.25, 0.52); k.stud(new THREE.TorusGeometry(0.36, 0.06, 7, 22).rotateX(Math.PI / 2), DARK, a, 0.42, 2.27, 0.52); }
  },
  well(k, w) { // small uplink dish
    k.cyl(0.8, 0.92, 0.3, DARK, [0, 0.12, 0], undefined, 8, { flat: true }).cyl(0.16, 0.26, 1.2, PANEL, [0, 0.8, 0], undefined, 10).box(0.5, 0.42, 0.34, YEL, [0, 0.62, 0.3]).ball(0.2, DARK, [0, 1.45, 0]).dish(1.05, 0.42, HULL, DARK, [0, 1.62, 0.12], [0.75, 0, 0]);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, p = new THREE.Vector3(Math.sin(a) * 0.92, 0.4, Math.cos(a) * 0.92).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.75), q = new THREE.Vector3(0, 1.02, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.75); k.rod([p.x, p.y + 1.62, p.z + 0.12], [q.x, q.y + 1.62, q.z + 0.12], 0.022, DARK); }
    w.ball(0.1, WARM, [0, 2.36, 0.8]);
  },
  bench(k) { // rack of air tanks
    for (const s of [-1, 1]) k.box(0.1, 0.72, 0.66, DARK, [s * 0.6, 0.34, 0]); k.box(1.4, 0.07, 0.6, DARK, [0, 0.12, 0]);
    [[-0.17, 0.36, HULL], [0.17, 0.36, YEL], [0, 0.68, HULL]].forEach(([z, y, c]) => { k.add(new THREE.CapsuleGeometry(0.165, 1.08, 6, 16).rotateZ(Math.PI / 2), c, [0, y, z]).add(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10).rotateZ(Math.PI / 2), PANEL, [0.76, y, z]); for (const x of [-0.3, 0.3]) k.add(new THREE.CylinderGeometry(0.172, 0.172, 0.05, 18).rotateZ(Math.PI / 2), BLACK, [x, y, z]); });
  },
  greenhouse(k, w) { // bio-dome: the only leaves for a very long way
    k.cyl(2.12, 2.26, 0.52, HULL, [0, 0.2, 0], undefined, 30).cyl(2.15, 2.15, 0.09, YEL, [0, 0.42, 0], undefined, 30).cyl(1.95, 1.95, 0.06, '#4a3a2c', [0, 0.48, 0], undefined, 24);
    const g = new THREE.IcosahedronGeometry(2.04, 1), p = g.attributes.position, seen = new Set(), V = (i) => [p.getX(i), p.getY(i), p.getZ(i)]; for (let i = 0; i < p.count; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const A = V(i + a), B = V(i + b), key = [A, B].map((v) => v.map((n) => n.toFixed(2)).join()).sort().join('|'); if (seen.has(key) || A[1] < -0.05 || B[1] < -0.05) continue; seen.add(key); k.rod([A[0], A[1] + 0.5, A[2]], [B[0], B[1] + 0.5, B[2]], 0.035, HULL); }
    const r = k.rand; for (let i = 0; i < 30; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.55, x = Math.cos(a) * d, z = Math.sin(a) * d, h = (1 - d / 2.3) * (0.7 + r()); k.cyl(0.025, 0.035, h, '#55702a', [x, 0.5 + h / 2, z], undefined, 5); for (let j = 0; j < 3; j++) k.ball(0.17 + r() * 0.13, ['#7fc832', '#a8e04a', '#4f9a2c', '#ff6f9a'][Math.floor(r() * 4)], [x + (r() - 0.5) * 0.3, 0.55 + h + (r() - 0.5) * 0.3, z + (r() - 0.5) * 0.3], [1, 0.75, 1], 0); }
    k.cyl(0.05, 0.05, 1.9, PANEL, [0, 1.4, 0], undefined, 8); w.add(new THREE.SphereGeometry(2.0, 32, 14, 0, TAU, 0, Math.PI / 2), '#ffffff', [0, 0.5, 0]);
  },
  pillar(k, w) { // docking gate, one leg
    k.cyl(0.66, 0.74, 0.34, DARK, [0, 0.12, 0], undefined, 8, { flat: true }).cyl(0.34, 0.52, 3.7, HULL, [0, 2.05, 0], undefined, 8, { flat: true, shade: 0.12 }).cyl(0.47, 0.5, 0.34, YEL, [0, 1.1, 0], undefined, 8, { flat: true }).cyl(0.42, 0.42, 0.4, DARK, [0, 3.98, 0], undefined, 8, { flat: true }); for (let i = 0; i < 3; i++) w.box(0.1, 0.44, 1.02 - i * 0.1, WARM, [0, 1.75 + i * 0.68, 0]);
  },
  column(k, w, s) { // black monoliths, older than any of this
    const h = 4.2 * s + 0.35; k.box(0.98, h, 0.46, '#121214', [0, h / 2 - 0.1, 0], [0, 0, s < 0.6 ? 0.12 : 0.02], { vary: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.3, r = 0.13 + 0.06 * (i % 3); k.add(new THREE.IcosahedronGeometry(r, 0), '#6f6a64', [Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.42], [a, a, 0], 1, { flat: true }); }
    const r = k.rand, tilt = s < 0.6 ? 0.12 : 0.02; for (let y = 0.45; y < h - 0.35; y += 0.24) { const wide = 0.12 + Math.floor(r() * 4) * 0.13, x = (r() - 0.5) * (0.72 - wide); w.box(wide, 0.045, 0.475, WARM, [x - (y - h / 2) * tilt, y - 0.1, 0], [0, 0, tilt]); }
  },
  crate(k) { k.box(0.98, 0.76, 0.98, HULL, [0, 0.36, 0]).box(1.02, 0.14, 1.02, YEL, [0, 0.38, 0]).box(0.6, 0.5, 0.6, YEL, [0.14, 1.0, -0.08], [0, 0.5, 0]).box(0.64, 0.09, 0.64, BLACK, [0.14, 1.0, -0.08], [0, 0.5, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.14, 0.82, 0.14, DARK, [x * 0.45, 0.37, z * 0.45]); },
  cart(k, w) { // rover
    k.box(2.1, 0.16, 0.98, PANEL, [0, 0.66, 0]).box(0.7, 0.36, 0.9, YEL, [-0.66, 0.9, 0]).box(0.5, 0.12, 0.86, DARK, [0.12, 0.84, 0]).box(0.12, 0.5, 0.86, DARK, [-0.16, 1.08, 0], [0, 0, 0.18]).box(0.16, 0.32, 0.7, HULL, [0.86, 0.86, 0], [0, 0, 0.3]).rod([0.62, 0.74, 0], [0.5, 1.22, 0], 0.03, DARK).torus(0.15, 0.025, DARK, [0.5, 1.22, 0], [0, 1.2, 0]);
    for (const x of [-0.78, 0, 0.78]) for (const z of [-0.66, 0.66]) k.add(new THREE.TorusGeometry(0.27, 0.095, 8, 20), DARK, [x, 0.36, z]).add(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14).rotateX(Math.PI / 2), HULL, [x, 0.36, z]).add(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10).rotateX(Math.PI / 2), YEL, [x, 0.36, z]);
    k.rod([-0.92, 1.0, 0.3], [-0.92, 2.1, 0.3], 0.025, PANEL).dish(0.34, 0.12, HULL, DARK, [-0.92, 2.1, 0.3], [0.5, 0, -0.5]); for (const z of [-0.26, 0.26]) w.ball(0.09, WARM, [0.98, 0.94, z]);
  },
  shed(k, w) { // propellant farm
    for (const x of [-0.92, 0.92]) { k.ball(0.88, HULL, [x, 1.32, 0], 1, 3, { vary: 0 }).torus(0.885, 0.07, YEL, [x, 1.32, 0], [Math.PI / 2, 0, 0]).torus(0.5, 0.03, PANEL, [x, 2.04, 0], [Math.PI / 2, 0, 0]).cyl(0.13, 0.13, 0.3, DARK, [x, 2.25, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; k.rod([x + Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78], [x + Math.cos(a) * 0.62, 1.05, Math.sin(a) * 0.62], 0.05, DARK); } }
    k.rod([-0.92, 2.38, 0], [0.92, 2.38, 0], 0.07, PANEL, 10).box(0.7, 1.0, 0.4, DARK, [0, 0.5, 1.1]); w.box(0.5, 0.28, 0.06, WARM, [0, 0.74, 1.3]); k.box(0.5, 0.1, 0.05, YEL, [0, 0.42, 1.3]);
  },
  windmill(k, w) { // deep-space telescope mount
    k.cyl(1.75, 2.36, 1.3, HULL, [0, 0.5, 0], undefined, 8, { flat: true, shade: 0.15 }).cyl(1.8, 1.8, 0.16, YEL, [0, 1.2, 0], undefined, 8, { flat: true }).cyl(2.42, 2.48, 0.24, DARK, [0, 0.06, 0], undefined, 8, { flat: true }); hatch(k, [0, 0.66, 2.06], 0.46); for (const a of [Math.PI / 2, -Math.PI / 2]) w.add(new THREE.BoxGeometry(0.9, 0.3, 0.1).rotateX(-0.42).rotateY(a), WARM, [Math.sin(a) * 1.95, 0.72, Math.cos(a) * 1.95]);
    const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; c.forEach(([x, z], i) => { const [u, v] = c[(i + 1) % 4]; k.rod([x * 1.1, 1.2, z * 1.1], [x * 0.42, 4.3, z * 0.42], 0.07, PANEL); for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) { const f = (q, t) => q * (1.1 - 0.68 * t); k.rod([f(x, t0), 1.2 + 3.1 * t0, f(z, t0)], [f(u, t1), 1.2 + 3.1 * t1, f(v, t1)], 0.035, PANEL).rod([f(u, t0), 1.2 + 3.1 * t0, f(v, t0)], [f(x, t1), 1.2 + 3.1 * t1, f(z, t1)], 0.035, PANEL); } }); k.cyl(0.72, 0.6, 0.34, DARK, [0, 4.4, 0], undefined, 16);
  },
};
function telescope() { const s = new Kit(7); s.box(1.0, 0.7, 0.5, YEL, [0, 0.4, -0.2]).cyl(0.16, 0.16, 1.5, DARK, [0, 0.75, 0], [0, 0, Math.PI / 2], 12); const q = new THREE.Vector3(1, 0, 0), T = 0.95, at = (x, y, z) => { const p = new THREE.Vector3(x, y, z).applyAxisAngle(q, T); return [p.x, p.y + 1.0, p.z + 0.35]; }; s.dish(2.7, 0.95, HULL, DARK, [0, 1.0, 0.35], [T, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; s.rod(at(Math.cos(a) * 1.9, 0.5, Math.sin(a) * 1.9), at(0, 2.3, 0), 0.035, PANEL); } const f = at(0, 2.35, 0); s.ball(0.2, YEL, f); return s; }

export function createProps(scene) {
  const solid = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.08 }), { clear: true, cold: 0.3 }), panes = {}, spinners = [];
  const place = (o, p, y) => { o.position.set(p.x, y, p.z); o.rotation.y = p.yaw; scene.add(o); return o; };
  const paneFor = (id) => panes[id] ??= { mat: enchant(new THREE.MeshStandardMaterial({ color: '#3a352c', emissive: '#ffc45a', emissiveIntensity: 0.0, roughness: 0.25 }), { clear: true, cold: 0 }), on: 0 };
  PROPS.forEach((p, i) => {
    const k = new Kit(100 + i), w = new Kit(200 + i), y = topHeight(isleById[p.isle], p.x, p.z) - 0.08;
    BUILD[p.kind](k, w, p.scale); place(k.mesh(solid), p, y);
    if (w.parts.length) { const dome = p.kind === 'greenhouse', pane = paneFor(dome ? 'dome' : p.isle); if (dome) { pane.isle = 'garden'; pane.mat.emissive.set('#b8ff5a'); pane.mat.color.set('#e8e4d8'); pane.mat.roughness = 0.06; pane.mat.envMapIntensity = 1.6; pane.mat.transparent = true; pane.mat.opacity = 0.2; pane.mat.depthWrite = false; } const m = w.mesh(pane.mat); m.castShadow = !dome; place(m, p, y); }
    if (p.kind === 'windmill') { const turn = telescope().mesh(solid), g = new THREE.Group(); turn.position.y = 4.5; g.add(turn); place(g, p, y); spinners.push({ turn, isle: p.isle, v: 0.04 }); }
  });
  // The two gate legs carry one arch.
  const [a, b] = PROPS.filter((p) => p.kind === 'pillar'), arch = new Kit(5), lights = new Kit(6), R = Math.hypot(a.x - b.x, a.z - b.z) / 2, y = topHeight(isleById.ruins, a.x, a.z) + 4.05;
  for (let i = 0; i < 9; i++) arch.torus(R, 0.27, i % 2 ? YEL : HULL, [0, 0, 0], [0, 0, i * Math.PI / 9], Math.PI / 9 + 0.004, 8); arch.torus(R, 0.31, DARK, [0, 0, 0], [0, 0, Math.PI / 2 - 0.09], 0.18, 6); for (let i = 1; i < 9; i++) { const t = i * Math.PI / 9; lights.ball(0.1, WARM, [Math.cos(t) * (R - 0.27), Math.sin(t) * (R - 0.27), 0], 1, 1); }
  for (const m of [arch.mesh(solid), lights.mesh(paneFor('ruins').mat)]) { m.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); scene.add(m); }
  return { solid, panes, spinners, update(dt, powerOf) {
    for (const [id, p] of Object.entries(panes)) { const t = powerOf(p.isle ?? id); p.on += (t - p.on) * (1 - Math.exp(-2.2 * dt)); p.mat.emissiveIntensity = 0.05 + p.on * (id === 'dome' ? 0.5 : 1.9); }
    for (const s of spinners) { s.v += ((0.04 + powerOf(s.isle) * 0.42) - s.v) * (1 - Math.exp(-0.9 * dt)); s.turn.rotation.y += s.v * dt; }
  } };
}

/** The rocket on its pad. The pad, its tower and its fins all stay inside the lighthouse's old footprint (3.3 m). */
export function createRocket(scene, solid) {
  const g = new THREE.Group(), ship = new THREE.Group(), pad = new Kit(61), k = new Kit(62);
  pad.cyl(3.18, 3.32, 0.62, DARK, [0, 0.1, 0], undefined, 36).cyl(2.2, 2.2, 0.06, BLACK, [0, 0.42, 0], undefined, 30); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; pad.box(0.44, 0.03, 0.42, i % 2 ? YEL : BLACK, [Math.sin(a) * 2.86, 0.415, Math.cos(a) * 2.86], [0, a, 0], { vary: 0 }); }
  // Launch tower on the far side from the door.
  const TW = 0.38, TZ = -2.72, TH = 15.2, c = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; c.forEach(([x, z], i) => { const [u, v] = c[(i + 1) % 4]; pad.rod([x * TW, 0.4, TZ + z * TW], [x * TW, TH, TZ + z * TW], 0.055, YEL); for (let j = 0; j < 12; j++) { const y0 = 0.4 + j * 1.2333, y1 = y0 + 1.2333; pad.rod([x * TW, y1, TZ + z * TW], [u * TW, y1, TZ + v * TW], 0.03, YEL, 5).rod([x * TW, y0, TZ + z * TW], [u * TW, y1, TZ + v * TW], 0.026, YEL, 5); } }); pad.rod([0, TH, TZ], [0, TH + 2.4, TZ], 0.04, PANEL).ball(0.1, YEL, [0, TH + 2.4, TZ]).box(0.95, 0.12, 0.95, DARK, [0, TH, TZ]);
  // Launch console where the lamplighter's door was.
  pad.box(1.1, 0.75, 0.42, HULL, [0, 0.72, 2.92]).box(1.16, 0.1, 0.5, YEL, [0, 1.12, 2.96], [0.35, 0, 0]); g.add(pad.mesh(solid));
  const arms = [6.2, 11.0].map((y) => { const a = new Kit(63); a.box(0.34, 0.2, 1.5, YEL, [0, 0, 0.75]).box(0.62, 0.5, 0.3, DARK, [0, 0, 1.42]); const m = a.mesh(solid); m.position.set(TW, y, TZ + TW); m.rotation.y = -0.12; g.add(m); return m; });

  const prof = [[0.72, 1.55], [1.05, 1.9], [1.32, 2.6], [1.66, 4.2], [1.86, 6.2], [1.9, 8.2], [1.76, 10.6], [1.44, 12.9], [1.02, 14.8], [0.5, 16.4], [0.14, 17.3], [0, 17.5]], R = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0; };
  const band = (y0, y1, color, grow = 0) => { const pts = []; for (let i = 0; i <= 10; i++) { const y = y0 + (y1 - y0) * i / 10; pts.push([R(y) + grow, y]); } k.lathe(pts, color, [0, 0, 0], 44, { vary: 0 }); };
  band(1.55, 3.3, DARK); band(3.3, 5.0, HULL); band(5.0, 5.35, YEL, 0.02); band(5.35, 11.9, HULL); band(11.9, 12.25, BLACK, 0.02); band(12.25, 17.5, YEL); k.cyl(0.03, 0.05, 1.2, PANEL, [0, 18.0, 0], undefined, 6).ball(0.09, HULL, [0, 18.6, 0]);
  k.lathe([[0.45, 1.9], [0.6, 1.4], [0.98, 0.78], [0.9, 0.78], [0.5, 1.4]], PANEL, [0, 0, 0], 28); // engine bell
  const fin = new THREE.Shape(); fin.moveTo(1.1, 2.3); fin.bezierCurveTo(1.7, 3.4, 1.72, 4.6, 1.72, 5.4); fin.bezierCurveTo(2.5, 4.9, 3.05, 3.2, 3.02, 0.62); fin.lineTo(2.66, 0.62); fin.bezierCurveTo(2.6, 1.6, 2.0, 2.1, 1.1, 2.3);
  for (let i = 0; i < 4; i++) k.add(new THREE.ExtrudeGeometry(fin, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.08).rotateY(i * Math.PI / 2 + Math.PI / 4), YEL, [0, 0, 0], undefined, 1, { vary: 0 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, y = 7.2; k.box(0.05, 3.0, 0.03, PANEL, [Math.sin(a + 0.5) * (R(y) + 0.0), y, Math.cos(a + 0.5) * (R(y) + 0.0)], [0, a + 0.5, 0]); }
  k.box(0.95, 1.6, 0.4, PANEL, [0, 4.15, R(4.15) - 0.12], [0.13, 0, 0]).box(0.72, 1.32, 0.4, DARK, [0, 4.15, R(4.15) - 0.07], [0.13, 0, 0]).box(0.4, 0.05, 0.05, YEL, [0, 4.1, R(4.1) + 0.15], [0.13, 0, 0]); for (const x of [-0.24, 0.24]) k.rod([x, 0.5, 2.05], [x, 3.4, R(3.4) + 0.12], 0.035, PANEL); for (let i = 0; i < 8; i++) { const t = i / 8; k.rod([-0.24, 0.6 + t * 2.8, 2.03 + t * (R(3.4) - 1.93)], [0.24, 0.6 + t * 2.8, 2.03 + t * (R(3.4) - 1.93)], 0.028, PANEL); }
  const windows = [], glass = (i) => new THREE.MeshStandardMaterial({ color: '#2c2820', emissive: '#ffd37a', emissiveIntensity: 0, roughness: 0.2 });
  for (let i = 0; i < 7; i++) { // seven portholes for the light to climb
    const yy = 6.0 + i * 0.92, a = i * 0.42 - 0.62, r = R(yy), w = new Kit(80 + i), size = 0.3; w.add(new THREE.CylinderGeometry(size, size, 0.12, 22).rotateX(Math.PI / 2).rotateY(a), '#ffffff', [Math.sin(a) * r, yy, Math.cos(a) * r]); k.add(new THREE.TorusGeometry(size + 0.03, 0.065, 8, 24).rotateY(a), DARK, [Math.sin(a) * (r + 0.05), yy, Math.cos(a) * (r + 0.05)]);
    const m = w.mesh(glass(i)); ship.add(m); windows.push(m.material);
  }
  const cockpit = new Kit(90); for (const a of [-0.55, 0, 0.55]) cockpit.add(new THREE.BoxGeometry(0.46, 0.62, 0.12).rotateX(-0.24).rotateY(a), '#ffffff', [Math.sin(a) * (R(13.6) + 0.0), 13.6, Math.cos(a) * (R(13.6) + 0.0)]); const nose = cockpit.mesh(glass(9)); ship.add(nose);
  ship.add(k.mesh(solid)); g.add(ship);
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), new THREE.MeshStandardMaterial({ color: '#5a2a10', emissive: '#ffb020', emissiveIntensity: 0.5, roughness: 0.3 })); button.position.set(0, 1.2, 3.0); g.add(button);
  const flame = jet(0.95, 9, 2.2); flame.position.y = 0.95; ship.add(flame); const flare = halo(15, 0.5, '#ffb648'), core = halo(5, 0.6, '#fff0c8'); flare.position.y = core.position.y = 0.2; ship.add(flare, core);
  const light = new THREE.PointLight('#ffb860', 0, 120, 1.5); scene.add(light); g.position.set(BEACON.x, BEACON.y - 0.1, BEACON.z); g.rotation.y = BEACON.yaw; scene.add(g);
  const trail = new A3GameTrailRibbon({ segments: 170, width: 0.55, color: '#ffe2a6', endColor: '#6a4a30', opacity: 0.24 }); trail.object3D.frustumCulled = false; scene.add(trail.object3D);

  // Straight up, then a long turn back over the asteroids just crossed. Fitted to the last camera move, so it stays in frame in both shapes.
  const HEAD = new THREE.Vector3(-0.36, 0, 0.933), at = new THREE.Vector3(), ahead = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), inv = new THREE.Quaternion().setFromAxisAngle(up, -BEACON.yaw), spin = new THREE.Quaternion().setFromAxisAngle(up, BEACON.yaw);
  const path = (t, out) => { const u = Math.max(0, t - 2.6), h = 0.95 * (u < 6 ? Math.pow(u, 2.5) : Math.pow(6, 2.5) + 2.5 * Math.pow(6, 1.5) * (u - 6)); return out.copy(HEAD).multiplyScalar(h).setY(0.62 * Math.pow(Math.min(t, 4), 2) + (t > 4 ? 21 * (1 - Math.exp(-(t - 4) / 4)) : 0) + h * 0.1); };
  let climb = 0, t = -1, tick = 0; const engine = new THREE.Vector3(), velocity = new THREE.Vector3();
  return { group: g, ship, engine, velocity, get flight() { return t; }, get height() { return ship.position.y; }, update(dt, time, game, camera) {
    const lit = game.beacon.lit, on = game.beacon.burning; climb = lit ? climb + dt : 0; if (on) t = t < 0 ? 0 : t + dt; else t = -1;
    windows.forEach((m, i) => { m.emissiveIntensity = lit ? 2.4 * THREE.MathUtils.smoothstep(climb, 0.1 + i * 0.17, 0.4 + i * 0.17) : 0; }); nose.material.emissiveIntensity = lit ? 2.2 * THREE.MathUtils.smoothstep(climb, 1.3, 1.7) : 0; button.material.emissiveIntensity = lit ? 3 : 0.6 + (game.lit === 5 ? 0.7 + 0.5 * Math.sin(time * 3) : 0);
    const swing = THREE.MathUtils.smoothstep(climb, 0.7, 1.9); arms.forEach((a, i) => { a.rotation.y = -0.12 + swing * (i ? 1.5 : 1.7); });
    const s = Math.max(0, t); path(s, at); path(s + 0.05, ahead).sub(at); velocity.copy(ahead).multiplyScalar(20); ahead.y *= 1 + 1.1 * Math.exp(-Math.max(0, s - 4) * 0.5); ahead.normalize(); if (s < 0.1) ahead.copy(up); q.setFromUnitVectors(up, ahead);
    const warm = lit ? THREE.MathUtils.smoothstep(climb, 1.25, 1.85) : 0, power = t < 0 ? 0 : Math.min(1, 0.35 + t * 1.3), shake = t >= 0 && t < 2.2 ? (1 - t / 2.2) * 0.05 : warm * (t < 0 ? 0.03 : 0);
    ship.position.copy(at).applyQuaternion(inv); ship.position.y -= 0.2; ship.position.x += Math.sin(time * 47) * shake; ship.position.z += Math.cos(time * 41) * shake; ship.quaternion.copy(inv).multiply(q).multiply(spin);
    flame.userData.set(power); flame.scale.y = 0.55 + 0.45 * Math.min(1, s / 2.5); engine.copy(at).add(g.position); engine.y += 0.6;
    const away = camera.position.distanceTo(engine); flare.visible = core.visible = power > 0; flare.material.opacity = power * 0.42; core.material.opacity = power * 0.6; flare.scale.setScalar(13 + away * 0.1); core.scale.setScalar(4 + away * 0.05);
    light.position.copy(engine).y += t < 0 ? 1 : -1.5 + Math.max(0, 3 - s); light.intensity = power * 320 * (1 + 0.05 * Math.sin(time * 23));
    if (t < 0) { trail.reset(engine); tick = 0; } else { tick += dt; while (tick > 1 / 15) { tick -= 1 / 15; if (s > 1.5) trail.push(engine, camera); else trail.reset(engine); } } trail.object3D.visible = s > 1.5;
  } };
}
