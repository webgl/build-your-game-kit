// Buildings and furniture. Windows are their own mesh per island, so they can wake with the lamp.
import * as THREE from 'three';
import { BEACON, PROPS, isleById, topHeight } from '../mechanics/layout.js';
import { enchant } from './light.js';
import { Kit } from './kit.js';

const CREAM = '#f0dcc0', TIMBER = '#7a5348', ROOF = '#b5543f', SLATE = '#5d5a80', STONE = '#bfa39a';
const gable = (w, h, d) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };

const BUILD = {
  cottage(k, w) {
    k.box(4.1, 0.4, 3.3, STONE, [0, 0.1, 0]).box(3.8, 2.3, 3.0, CREAM, [0, 1.35, 0], undefined, { shade: 0.18 }).add(gable(3.8, 1.75, 2.96), CREAM, [0, 2.48, 0]);
    for (const s of [-1, 1]) {
      k.box(2.95, 0.16, 3.75, ROOF, [s * 1.12, 3.28, 0], [0, 0, -s * 0.745]);
      for (let i = 0; i < 4; i++) k.box(0.08, 0.1, 3.8, '#9c4436', [s * (0.35 + i * 0.52), 4.04 - i * 0.48, 0], [0, 0, -s * 0.745]);
      for (const z of [-1.5, 1.5]) k.box(0.17, 2.4, 0.17, TIMBER, [s * 1.86, 1.4, z]);
    }
    k.box(3.9, 0.15, 0.14, TIMBER, [0, 2.48, 1.5]).box(0.62, 1.7, 0.62, '#b07a6c', [-1.05, 4.15, -0.6]).box(0.76, 0.16, 0.76, STONE, [-1.05, 5.0, -0.6]);
    k.box(0.98, 1.72, 0.12, '#4f7a78', [0.75, 1.12, 1.52]).box(1.2, 0.12, 0.2, TIMBER, [0.75, 2.04, 1.55]).box(1.3, 0.18, 0.6, STONE, [0.75, 0.2, 1.85]).ball(0.045, '#e8c05a', [0.42, 1.1, 1.61]);
    for (const [x, y, z, r] of [[-0.85, 1.5, 1.51, 0], [1.91, 1.5, 0.1, Math.PI / 2], [0, 3.1, 1.49, 0]]) {
      const c = Math.cos(r), s = Math.sin(r), W = y > 3 ? 0.5 : 0.86; w.box(W, W, 0.06, '#ffb45e', [x, y, z], [0, r, 0]);
      k.box(W + 0.16, 0.1, 0.16, TIMBER, [x, y - W / 2 - 0.02, z], [0, r, 0]).box(W + 0.16, 0.1, 0.14, TIMBER, [x, y + W / 2 + 0.02, z], [0, r, 0]).box(0.06, W, 0.1, TIMBER, [x + s * 0.02, y, z + c * 0.02], [0, r, 0]).box(W, 0.05, 0.1, TIMBER, [x + s * 0.02, y, z + c * 0.02], [0, r, 0]);
    }
    k.box(1.0, 0.22, 0.26, '#8f5a44', [-0.85, 0.93, 1.68]); for (let i = 0; i < 6; i++) k.ball(0.11, i % 2 ? '#f07f8f' : '#ffd166', [-1.22 + i * 0.15, 1.08 + (i % 3) * 0.03, 1.7], 1, 1);
  },
  well(k) {
    k.cyl(0.78, 0.86, 0.8, STONE, [0, 0.35, 0], undefined, 12, { flat: true, shade: 0.25 }).cyl(0.6, 0.6, 0.06, '#2a2742', [0, 0.76, 0]);
    for (const s of [-1, 1]) k.box(0.13, 1.8, 0.13, TIMBER, [s * 0.74, 1.3, 0]).box(1.02, 0.09, 1.3, ROOF, [s * 0.42, 2.36, 0], [0, 0, -s * 0.62]);
    k.cyl(0.07, 0.07, 1.5, TIMBER, [0, 1.75, 0], [0, 0, Math.PI / 2], 8).cyl(0.18, 0.14, 0.26, '#8f6a52', [0.1, 1.15, 0], undefined, 10).cyl(0.012, 0.012, 0.5, '#d8c0a0', [0.1, 1.5, 0], undefined, 4);
  },
  bench(k) { k.box(1.5, 0.08, 0.2, '#a8765a', [0, 0.46, -0.12]).box(1.5, 0.08, 0.2, '#a8765a', [0, 0.46, 0.12]).box(1.5, 0.2, 0.06, '#a8765a', [0, 0.86, -0.27], [-0.2, 0, 0]); for (const s of [-1, 1]) k.box(0.08, 0.46, 0.42, '#3b3654', [s * 0.62, 0.22, 0]).box(0.07, 0.56, 0.07, '#3b3654', [s * 0.62, 0.7, -0.24], [-0.2, 0, 0]); },
  greenhouse(k, w) {
    k.box(3.2, 0.5, 2.4, STONE, [0, 0.22, 0]).box(2.7, 0.3, 0.6, '#6b4a44', [0, 0.6, 0.55]).box(2.7, 0.3, 0.6, '#6b4a44', [0, 0.6, -0.55]); for (let i = 0; i < 16; i++) k.ball(0.2 + 0.12 * ((i * 7) % 5) / 4, ['#5fae58', '#8fcf5a', '#ff8fa6', '#4f9a6c'][i % 4], [-1.2 + (i % 8) * 0.34, 0.95 + 0.25 * ((i * 3) % 4), i < 8 ? 0.55 : -0.55], [1, 1.25, 1], 1); w.box(3.0, 1.5, 2.2, '#7fd0b0', [0, 1.2, 0]).add(gable(3.0, 0.95, 2.2), '#8fe0bc', [0, 1.95, 0]);
    for (const x of [-1.52, -0.5, 0.5, 1.52]) for (const z of [-1.12, 1.12]) k.box(0.08, 1.55, 0.08, CREAM, [x, 1.2, z]);
    for (const s of [-1, 1]) { k.box(0.08, 0.08, 2.4, CREAM, [s * 1.52, 1.97, 0]); for (const z of [-1.12, 0, 1.12]) k.box(1.86, 0.08, 0.08, CREAM, [s * 0.76, 2.44, z], [0, 0, -s * 0.565]); }
    k.box(0.1, 0.1, 2.5, CREAM, [0, 2.92, 0]).box(3.1, 0.08, 0.08, CREAM, [0, 1.97, 1.12]).box(3.1, 0.08, 0.08, CREAM, [0, 1.97, -1.12]);
  },
  pillar(k) { k.box(1.15, 0.35, 1.15, STONE, [0, 0.12, 0]).box(0.86, 3.6, 0.86, STONE, [0, 2.05, 0], undefined, { flat: true, shade: 0.25 }).box(1.12, 0.3, 1.12, '#cdb3a6', [0, 3.95, 0]).box(0.95, 0.5, 0.95, STONE, [0.03, 4.3, 0.02], [0, 0.2, 0.03]).ball(0.3, '#6f9a55', [0.2, 4.6, 0.1], [1.2, 0.5, 1.1], 1); },
  column(k, w, s) { const h = 4.2 * s; k.cyl(0.62, 0.68, 0.28, STONE, [0, 0.1, 0], undefined, 14).cyl(0.42, 0.48, h, '#cdb3a6', [0, h / 2, 0], undefined, 10, { flat: true, shade: 0.2 }).cyl(0.4, 0.43, 0.18, STONE, [0.05, h + 0.06, 0], [0.22, 0, 0.16], 10, { flat: true }).ball(0.26, '#6f9a55', [0.18, 0.25, 0.36], [1.3, 0.6, 1], 1); },
  crate(k) { k.box(0.9, 0.8, 0.9, '#a8765a', [0, 0.38, 0]).box(0.6, 0.55, 0.6, '#b98a66', [0.15, 1.04, -0.08], [0, 0.5, 0]); for (const s of [-1, 1]) k.box(0.96, 0.09, 0.96, TIMBER, [0, 0.38 + s * 0.35, 0]); },
  cart(k) { k.box(2.0, 0.12, 1.2, '#a8765a', [0, 0.72, 0]); for (const s of [-1, 1]) { k.box(2.0, 0.4, 0.08, '#a8765a', [0, 0.95, s * 0.58]).add(new THREE.TorusGeometry(0.5, 0.06, 6, 20), TIMBER, [0.2, 0.5, s * 0.72]); for (let i = 0; i < 4; i++) k.box(0.95, 0.05, 0.05, TIMBER, [0.2, 0.5, s * 0.72], [0, 0, i * Math.PI / 4]); k.box(1.4, 0.08, 0.08, TIMBER, [-1.5, 0.6, s * 0.4], [0, 0, 0.2]); } for (let i = 0; i < 18; i++) k.ball(0.17, i % 3 ? '#e0532f' : '#f2a03d', [-0.75 + (i % 6) * 0.3, 0.92 + Math.floor(i / 12) * 0.2, -0.32 + (Math.floor(i / 6) % 3) * 0.32], 1, 1); },
  shed(k, w) { k.box(2.9, 1.9, 2.2, '#e8d3bb', [0, 0.95, 0], undefined, { shade: 0.2 }).add(gable(2.9, 0.95, 2.2), '#e8d3bb', [0, 1.88, 0]); for (const s of [-1, 1]) k.box(1.95, 0.13, 2.7, SLATE, [s * 0.76, 2.36, 0], [0, 0, -s * 0.58]); k.box(0.8, 1.5, 0.1, '#4f7a78', [-0.6, 0.8, 1.12]); w.box(0.6, 0.6, 0.06, '#ffb45e', [0.65, 1.15, 1.11]); k.box(0.76, 0.08, 0.14, TIMBER, [0.65, 0.82, 1.13]).box(0.05, 0.6, 0.1, TIMBER, [0.65, 1.15, 1.12]); },
  windmill(k, w) {
    k.cyl(1.35, 2.2, 5.6, CREAM, [0, 2.7, 0], undefined, 10, { flat: true, shade: 0.22 }).cyl(2.25, 2.4, 0.5, STONE, [0, 0.15, 0], undefined, 10, { flat: true }).cyl(1.55, 1.55, 0.18, TIMBER, [0, 5.5, 0], undefined, 10).add(new THREE.ConeGeometry(1.7, 1.6, 10), ROOF, [0, 6.35, 0], undefined, 1, { flat: true });
    k.box(0.95, 1.7, 0.2, '#4f7a78', [0, 1.05, 2.02], [-0.15, 0, 0]).cyl(0.13, 0.13, 1.1, TIMBER, [0, 5.0, 1.75], [Math.PI / 2, 0, 0], 8);
    for (const [y, z] of [[2.9, 1.76], [4.2, 1.55]]) { w.box(0.5, 0.6, 0.08, '#ffb45e', [0, y, z], [-0.15, 0, 0]); k.box(0.66, 0.09, 0.16, TIMBER, [0, y - 0.34, z + 0.05]).box(0.05, 0.6, 0.12, TIMBER, [0, y, z + 0.01], [-0.15, 0, 0]); }
  },
};

export function createProps(scene) {
  const solid = enchant(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), { clear: true }), panes = {}, spinners = [];
  const place = (o, p, y) => { o.position.set(p.x, y, p.z); o.rotation.y = p.yaw; scene.add(o); return o; };
  const paneFor = (id) => panes[id] ??= { mat: new THREE.MeshStandardMaterial({ color: '#2b2747', vertexColors: false, emissive: '#ff9a3c', emissiveIntensity: 0.0, roughness: 0.25 }), on: 0 };
  PROPS.forEach((p, i) => {
    const k = new Kit(100 + i), w = new Kit(200 + i), y = topHeight(isleById[p.isle], p.x, p.z) - 0.08;
    BUILD[p.kind](k, w, p.scale); place(k.mesh(solid), p, y);
    if (w.parts.length) { const pane = paneFor(p.kind === 'greenhouse' ? 'greenhouse' : p.isle); if (p.kind === 'greenhouse') { pane.isle = 'garden'; pane.mat.emissive.set('#8fe07a'); pane.mat.color.set('#9fd8d8'); pane.mat.transparent = true; pane.mat.opacity = 0.3; pane.mat.depthWrite = false; } place(w.mesh(pane.mat), p, y); }
    if (p.kind === 'windmill') {
      const s = new Kit(7); s.cyl(0.24, 0.24, 0.35, TIMBER, [0, 0, 0], [Math.PI / 2, 0, 0], 10);
      for (let a = 0; a < 4; a++) { const r = a * Math.PI / 2, c = Math.cos(r), n = Math.sin(r), at = (x, yy) => [x * c - yy * n, x * n + yy * c, 0]; s.box(0.11, 3.9, 0.1, TIMBER, at(0, 1.95), [0, 0, r]).box(0.82, 2.9, 0.04, '#f5e6cc', at(0.46, 2.35), [0, 0.12, r]); for (let j = 0; j < 5; j++) s.box(0.86, 0.05, 0.07, TIMBER, at(0.44, 1.0 + j * 0.68), [0, 0, r]); }
      const sails = s.mesh(solid), g = new THREE.Group(); sails.position.set(0, 5.0, 2.36); g.add(sails); place(g, p, y); spinners.push({ sails, isle: p.isle, v: 0.12 });
    }
  });
  // A lintel makes the two ruined pillars an arch.
  const [a, b] = PROPS.filter((p) => p.kind === 'pillar'), arch = new Kit(5), len = Math.hypot(a.x - b.x, a.z - b.z), y = topHeight(isleById.ruins, a.x, a.z) + 4.45;
  arch.box(len + 1.3, 0.55, 0.9, STONE, [0, 0, 0], undefined, { flat: true }).box(len * 0.55, 0.4, 0.8, '#cdb3a6', [-0.4, 0.45, 0], [0, 0.03, 0.02]); for (let i = 0; i < 9; i++) arch.ball(0.2, '#6f9a55', [-len / 2 + i * len / 8, -0.2 - 0.25 * (i % 3), 0.42], [0.8, 1.4 + (i % 3) * 0.6, 0.6], 1);
  const m = arch.mesh(solid); m.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); scene.add(m);
  return { solid, panes, spinners, update(dt, powerOf) {
    for (const [id, p] of Object.entries(panes)) { const t = powerOf(p.isle ?? id); p.on += (t - p.on) * (1 - Math.exp(-2.2 * dt)); p.mat.emissiveIntensity = 0.03 + p.on * (id === 'greenhouse' ? 0.55 : 2.4); }
    for (const s of spinners) { s.v += ((0.12 + powerOf(s.isle) * 1.1) - s.v) * (1 - Math.exp(-0.9 * dt)); s.sails.rotation.z += s.v * dt; }
  } };
}

export function createLighthouse(scene, solid) {
  const g = new THREE.Group(), k = new Kit(61), H = BEACON.height, R = (y) => 2.95 - 1.25 * Math.pow(y / H, 0.85);
  k.cyl(3.15, 3.35, 0.6, STONE, [0, 0.1, 0], undefined, 24);
  for (let i = 0; i < 6; i++) { const y0 = i * H / 6, y1 = (i + 1) * H / 6; k.cyl(R(y1), R(y0), H / 6, i % 2 ? '#d9553f' : '#f7e8d2', [0, (y0 + y1) / 2 + 0.3, 0], undefined, 32, { vary: 0.01 }); }
  k.cyl(2.45, 1.95, 0.4, STONE, [0, H + 0.4, 0], undefined, 28).cyl(1.15, 1.25, 0.6, '#f7e8d2', [0, H + 0.85, 0], undefined, 20);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; k.cyl(0.035, 0.035, 0.9, '#3b3654', [Math.cos(a) * 2.32, H + 1.0, Math.sin(a) * 2.32], undefined, 6); }
  for (const y of [1.02, 1.44]) k.add(new THREE.TorusGeometry(2.32, 0.04, 6, 40), '#3b3654', [0, H + y, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.box(0.08, 1.9, 0.08, '#3b3654', [Math.cos(a) * 1.12, H + 2.05, Math.sin(a) * 1.12], [0, -a, 0]); }
  k.lathe([[1.42, 0], [1.36, 0.16], [0.95, 0.66], [0.4, 0.98], [0.1, 1.12], [0.1, 1.4], [0, 1.5]], '#d9553f', [0, H + 2.98, 0], 24).ball(0.17, '#ffd98a', [0, H + 4.55, 0]);
  const door = 2.98; k.box(1.7, 2.5, 0.5, STONE, [0, 1.35, door - 0.12]).box(1.12, 2.0, 0.2, '#4f7a78', [0, 1.15, door + 0.12]).box(2.1, 0.22, 1.1, STONE, [0, 0.24, door + 0.4]).ball(0.06, '#ffd98a', [0.36, 1.15, door + 0.25]);
  g.add(k.mesh(solid));
  const windows = [];
  for (let i = 0; i < 7; i++) { // a stair of windows for the flame to climb
    const y = 3.4 + i * 1.95, a = i * 0.72 - 0.35, r = R(y) - 0.02, w = new Kit(80 + i); w.box(0.5, 0.82, 0.14, '#ffffff', [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0]);
    const m = w.mesh(new THREE.MeshStandardMaterial({ color: '#2b2747', emissive: '#ffa545', emissiveIntensity: 0, roughness: 0.3 })); g.add(m); windows.push(m.material);
  }
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 16), new THREE.MeshStandardMaterial({ color: '#4a4668', emissive: '#ffd07a', emissiveIntensity: 0, roughness: 0.15 })); lens.position.y = H + 2.05; lens.scale.y = 1.15; g.add(lens);
  const beams = new THREE.Group(), uPower = { value: 0 }; beams.position.y = H + 2.05;
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uPower },
    vertexShader: 'varying float vA; varying vec3 vN, vV; void main(){ vA = clamp(uv.y, 0.0, 1.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uPower; varying float vA; varying vec3 vN, vV; void main(){ float e = pow(clamp(abs(dot(normalize(vN + 1e-6), normalize(vV + 1e-6))), 0.0, 1.0), 2.2); float t = clamp(vA, 0.0, 1.0); float a = t * t * e * uPower * 0.42; gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.66, 0.3), t) * 1.35, a); }' });
  for (const s of [0, Math.PI]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 8, 150, 40, 1, true).translate(0, -75, 0).rotateX(-Math.PI / 2), beamMat); c.rotation.y = s; c.frustumCulled = false; beams.add(c); }
  g.add(beams); g.position.set(BEACON.x, BEACON.y - 0.1, BEACON.z); g.rotation.y = BEACON.yaw; scene.add(g);
  let climb = 0, burn = 0;
  return { group: g, get burn() { return burn; }, update(dt, game) {
    const lit = game.beacon.lit, on = game.beacon.burning; climb = lit ? climb + dt : 0; burn = on ? Math.min(1, burn + dt * 0.8) : 0;
    windows.forEach((m, i) => { m.emissiveIntensity = lit ? 3 * THREE.MathUtils.smoothstep(climb, 0.15 + i * 0.22, 0.45 + i * 0.22) : 0; });
    lens.material.emissiveIntensity = burn * 5; uPower.value = burn; beams.rotation.y = -0.75 + Math.max(0, climb - 1.85) * 0.42; beams.visible = burn > 0;
  } };
}
