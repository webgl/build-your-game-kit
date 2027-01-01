// The lamplighter: red coat, crooked hat, long scarf, a pole with a live flame, and an umbrella for the long way down.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { flameMaterial, halo } from './lamps.js';
import { A3GameTrailRibbon } from '../vendor/a3game/engine/vfx-kit.js';
import { createContactShadow } from '../vendor/a3game/engine/visual-kit.js';
import { groundAt } from '../mechanics/layout.js';

const COAT = '#d8402f', DARK = '#33294f', SKIN = '#ffcfa6', CREAM = '#ffeccb', BOOT = '#96603c', BRASS = '#e5b45a';
const lerp = THREE.MathUtils.lerp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

function umbrellaGeometry() {
  const pos = [], colors = [], index = [], ribs = 8, sub = 4, rings = 7, red = new THREE.Color(COAT), cream = new THREE.Color(CREAM);
  for (let p = 0; p < ribs; p++) { const c = p % 2 ? cream : red, start = pos.length / 3;
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= sub; j++) { const t = i / rings, f = j / sub, a = ((p + f) / ribs) * Math.PI * 2, bow = Math.sin(f * Math.PI), r = Math.sin(t * 1.28) * 1.04 * (1 - 0.1 * bow * t * t); pos.push(Math.cos(a) * r, Math.cos(t * 1.28) * 0.62 - 0.05 * bow * t + 0.06 * bow * t * t, Math.sin(a) * r); const s = 0.82 + 0.18 * bow; colors.push(c.r * s, c.g * s, c.b * s); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < sub; j++) { const a = start + i * (sub + 1) + j, b = a + sub + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}

export function createCharacter(scene, game) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), root = new THREE.Group(), lean = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(lean); lean.add(body);
  const part = (kit, parent, x = 0, y = 0, z = 0) => { const m = kit.mesh(mat); m.position.set(x, y, z); parent.add(m); return m; };
  // Local forward is -Z, the convention the reference runtime uses.
  const torso = part(new Kit(1).lathe([[0.0, 0.62], [0.13, 0.6], [0.185, 0.5], [0.205, 0.32], [0.2, 0.14], [0.21, 0.04]], COAT, [0, 0, 0], 20, { vary: 0 }).cyl(0.213, 0.216, 0.07, DARK, [0, 0.13, 0], undefined, 20).box(0.09, 0.08, 0.03, BRASS, [0, 0.13, -0.212]).ball(0.02, BRASS, [0, 0.3, -0.206]).ball(0.02, BRASS, [0, 0.42, -0.196]).box(0.2, 0.17, 0.09, '#8a5a3c', [0.23, 0.05, 0.02], [0, Math.PI / 2, 0]).box(0.04, 0.62, 0.02, '#8a5a3c', [0.04, 0.33, 0.195], [0.12, 0, 0.62]), body, 0, 0.52, 0);
  const skirt = part(new Kit(2).lathe([[0.205, 0.12], [0.24, 0], [0.285, -0.1], [0.345, -0.18], [0.33, -0.194], [0.2, 0.0]], COAT, [0, 0, 0], 22, { vary: 0, shade: 0.2 }).add(new THREE.TorusGeometry(0.338, 0.016, 6, 26), BRASS, [0, -0.182, 0], [Math.PI / 2, 0, 0]), body, 0, 0.56, 0); skirt.material = mat.clone(); skirt.material.side = THREE.DoubleSide;
  const head = new THREE.Group(); head.position.set(0, 1.2, 0); body.add(head);
  part(new Kit(3).ball(0.2, SKIN, [0, 0.06, 0], [1, 0.98, 0.96], 3, { vary: 0 }).ball(0.034, '#f2a583', [0, 0.04, -0.2], 1, 2).ball(0.026, '#2a1d30', [-0.075, 0.085, -0.178], [1, 1.45, 0.6]).ball(0.026, '#2a1d30', [0.075, 0.085, -0.178], [1, 1.45, 0.6]).ball(0.035, '#ff9d86', [-0.12, 0.015, -0.155], [1, 0.65, 0.5]).ball(0.035, '#ff9d86', [0.12, 0.015, -0.155], [1, 0.65, 0.5])
    .ball(0.12, '#6b3a2c', [0.12, 0.05, 0.1], [1, 1.1, 1], 2).ball(0.12, '#6b3a2c', [-0.12, 0.05, 0.1], [1, 1.1, 1], 2).ball(0.13, '#6b3a2c', [0, 0.03, 0.13], 1, 2), head);
  const hat = part(new Kit(4).lathe([[0, 0.02], [0.2, 0.02], [0.345, -0.012], [0.36, 0.01], [0.22, 0.05], [0.185, 0.08], [0.18, 0.28], [0.205, 0.4], [0.19, 0.43], [0, 0.435]], DARK, [0, 0, 0], 26, { vary: 0 }).cyl(0.19, 0.194, 0.06, BRASS, [0, 0.105, 0], undefined, 24).add(new THREE.ConeGeometry(0.035, 0.3, 6), CREAM, [0.19, 0.24, 0.03], [0.25, 0, -0.3]), head, 0, 0.165, 0.012); hat.rotation.set(-0.06, 0, 0.1);
  const legs = [-1, 1].map((s) => { const hip = new THREE.Group(); hip.position.set(s * 0.105, 0.5, 0); body.add(hip); part(new Kit(5).cyl(0.075, 0.066, 0.26, DARK, [0, -0.12, 0], undefined, 10), hip); const knee = new THREE.Group(); knee.position.y = -0.24; hip.add(knee); part(new Kit(6).cyl(0.066, 0.078, 0.2, BOOT, [0, -0.1, 0], undefined, 10).cyl(0.088, 0.088, 0.035, CREAM, [0, -0.02, 0], undefined, 12).box(0.145, 0.1, 0.25, BOOT, [0, -0.205, -0.04]), knee); return { hip, knee }; });
  const arm = (s) => { const g = new THREE.Group(); g.position.set(s * 0.195, 1.02, 0); body.add(g); part(new Kit(7).ball(0.085, COAT, [0, 0, 0], 1, 2, { vary: 0 }).cyl(0.075, 0.07, 0.2, COAT, [0, -0.1, 0], undefined, 12, { vary: 0 }), g); const e = new THREE.Group(); e.position.y = -0.2; g.add(e); part(new Kit(8).cyl(0.068, 0.082, 0.18, COAT, [0, -0.08, 0], undefined, 12, { vary: 0 }).cyl(0.09, 0.09, 0.05, CREAM, [0, -0.17, 0], undefined, 12).ball(0.07, '#8a5a3c', [0, -0.23, 0], 1, 2), e); return { g, e }; };
  const left = arm(-1), right = arm(1);

  const pole = new THREE.Group(); right.e.add(pole); pole.position.set(0, -0.23, 0);
  part(new Kit(9).cyl(0.019, 0.023, 2.0, '#8f5f42', [0, 0.52, 0], undefined, 8).cyl(0.03, 0.03, 0.12, BRASS, [0, 1.46, 0], undefined, 10).add(new THREE.TorusGeometry(0.075, 0.014, 6, 14, Math.PI * 1.3), BRASS, [0.075, 1.55, 0], [0, 0, 0.6]).cyl(0.055, 0.03, 0.07, BRASS, [0, 1.55, 0], undefined, 10), pole);
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.46).translate(0, 0.14, 0), flameMaterial(9.1)); flame.position.y = 1.58; pole.add(flame); const glow = halo(1.25, 0.3); glow.position.y = 1.66; pole.add(glow);
  const light = new THREE.PointLight('#ff9a48', 9, 9, 1.6); scene.add(light); // carried in the world so the arm's scale never touches it
  const umbrella = new THREE.Group(); lean.add(umbrella); umbrella.position.set(-0.16, 1.42, -0.1);
  const canopyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: '#ff6a30', emissiveIntensity: 0.22 }), canopy = new THREE.Mesh(umbrellaGeometry(), canopyMat); canopy.castShadow = true; canopy.position.y = 0.42; umbrella.add(canopy); part(new Kit(10).cyl(0.016, 0.016, 1.12, '#8f5f42', [0, 0.48, 0], undefined, 8).ball(0.03, BRASS, [0, 1.09, 0]), umbrella);
  const furled = part(new Kit(11).add(new THREE.ConeGeometry(0.06, 0.72, 10), COAT, [0, 0, 0], [Math.PI, 0, 0]).cyl(0.012, 0.012, 0.95, '#8f5f42', [0, 0.05, 0], undefined, 6), body, -0.03, 0.86, 0.24); furled.rotation.z = 0.7;

  // Scarf: a short verlet rope drawn as a two-sided ribbon.
  const N = 11, SEG = 0.115, pts = Array.from({ length: N }, () => new THREE.Vector3()), old = pts.map((p) => p.clone()), sg = new THREE.BufferGeometry(), sp = new Float32Array(N * 6), sc = new Float32Array(N * 6), idx = [], cr = new THREE.Color(CREAM), rr = new THREE.Color('#f0a83c');
  for (let i = 0; i < N; i++) { const c = i % 4 === 3 ? rr : cr; sc.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6); if (i < N - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); sg.setIndex(idx); const scarf = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, emissive: '#ffb98a', emissiveIntensity: 0.1 })); scarf.frustumCulled = false; scarf.castShadow = true; scene.add(scarf);
  part(new Kit(12).add(new THREE.TorusGeometry(0.135, 0.055, 8, 20), CREAM, [0, 0, 0], [Math.PI / 2, 0, 0]), body, 0, 1.1, 0);
  const trail = new A3GameTrailRibbon({ segments: 22, width: 0.085, color: '#ffa648', endColor: '#c2341a', opacity: 0.42 }); scene.add(trail.object3D);
  const blot = createContactShadow({ radius: 0.62, opacity: 0.55, color: '#1a1030' }); blot.renderOrder = 2; scene.add(blot);

  const tip = new THREE.Vector3(), neck = new THREE.Vector3(), v = new THREE.Vector3(), side = new THREE.Vector3(), pose = { lx: 0, rx: 0, rz: 0, lz: 0, le: 0, re: 0, tilt: 0, roll: 0, squash: 0, sv: 0, open: 0, ov: 0, run: 0, lift: 0, pole: 0 };
  let first = true, acc = 0, ribbon = 0, lastYaw = 0, turn = 0, raise = 0, wave = 0;
  game.on('land', ({ speed }) => { pose.sv -= Math.min(5.5, 1.2 + speed * 0.4); }); game.on('jump', () => { pose.sv += 4.2; });
  for (const e of ['started', 'restarted', 'respawn', 'title']) game.on(e, () => { first = true; });

  return {
    root, tip, neck, trail, light,
    update(dt, pos, time, camera) {
      const p = game.player, busy = game.mode === 'lighting' || (game.mode === 'finale' && game.modeTime < 1.2), won = game.beacon.burning;
      const yawDiff = Math.atan2(Math.sin(p.yaw - lastYaw), Math.cos(p.yaw - lastYaw)); lastYaw = p.yaw; turn = damp(turn, dt ? THREE.MathUtils.clamp(yawDiff / dt, -4, 4) : 0, 8, dt);
      root.position.copy(pos); root.rotation.y = p.yaw;
      const speed = p.grounded ? Math.min(1, p.speed / 5.9) : 0; pose.run = damp(pose.run, speed, 12, dt); const ph = p.stride * Math.PI, s = Math.sin(ph), run = pose.run, air = !p.grounded, gl = p.gliding;
      raise = damp(raise, busy ? 1 : 0, busy ? 13 : 6, dt); wave = damp(wave, won ? 1 : 0, 4, dt);
      pose.sv += (-pose.squash * 260 - pose.sv * 17) * dt; pose.squash = THREE.MathUtils.clamp(pose.squash + pose.sv * dt, -0.32, 0.3); lean.scale.set(1 - pose.squash * 0.55, 1 + pose.squash, 1 - pose.squash * 0.55);
      pose.ov += ((gl ? 1 : 0) - pose.open) * 190 * dt; pose.ov *= Math.exp(-(gl ? 15 : 22) * dt); pose.open = THREE.MathUtils.clamp(pose.open + pose.ov * dt, 0, 1.18);
      umbrella.visible = pose.open > 0.03; furled.visible = !umbrella.visible; canopy.scale.set(0.12 + 0.88 * pose.open, 1.7 - 0.7 * Math.min(1, pose.open), 0.12 + 0.88 * pose.open); umbrella.scale.setScalar(0.5 + 0.5 * Math.min(1, pose.open));
      pose.tilt = damp(pose.tilt, gl ? -0.34 : air ? (p.vy > 0 ? -0.16 : 0.1) : -0.27 * run, 8, dt); pose.roll = damp(pose.roll, THREE.MathUtils.clamp(turn * (gl ? 0.16 : 0.065), -0.4, 0.4), 6, dt); lean.rotation.set(pose.tilt, 0, pose.roll);
      umbrella.rotation.set(-pose.tilt * 0.75 + 0.06 * Math.sin(time * 2.3), 0, -pose.roll * 0.4 + 0.05 * Math.sin(time * 1.7));
      const breathe = Math.sin(time * 2.1) * 0.012 * (1 - run); body.position.y = Math.abs(Math.cos(ph)) * 0.105 * run + breathe; body.rotation.y = s * 0.13 * run;
      legs.forEach((l, i) => { const q = i ? 1 : -1, sw = s * q; let hip = sw * 1.12 * run + 0.12 * run, knee = -Math.max(0, Math.cos(ph) * q) * 1.6 * run - 0.12 * run;
        if (gl) { hip = -0.28 - i * 0.16 + Math.sin(time * 3.1 + i * 1.7) * 0.16; knee = -0.5 + Math.sin(time * 2.6 + i) * 0.16; } else if (air) { hip = i ? 0.75 : -0.5; knee = i ? -1.0 : -0.55; }
        l.hip.rotation.x = damp(l.hip.rotation.x, hip, air ? 11 : 26, dt); l.knee.rotation.x = damp(l.knee.rotation.x, knee, air ? 11 : 26, dt); });
      // Arms: the left takes the umbrella, the right always minds the flame.
      const la = gl ? 2.85 : air ? 0.9 : -s * 0.95 * run + breathe * 3, le = gl ? 0.2 : 0.25 + 0.7 * run; pose.lx = damp(pose.lx, la + wave * 2.6, 15, dt); pose.le = damp(pose.le, le, 14, dt); pose.lz = damp(pose.lz, gl ? 0.12 : air ? -0.7 : -0.14, 12, dt); left.g.rotation.set(pose.lx, 0, pose.lz + wave * 0.25 * Math.sin(time * 9)); left.e.rotation.x = pose.le;
      const ra = gl ? 0.1 : air ? 0.5 : 0.42 + s * 0.3 * run; pose.rx = damp(pose.rx, lerp(ra, 2.0, raise), 14, dt); pose.re = damp(pose.re, lerp(gl ? 0.25 : 0.85, 0.2, raise), 14, dt); pose.out = damp(pose.out ?? 0, gl ? 1 : 0, 9, dt); right.g.rotation.set(pose.rx, 0, lerp(0.16, 0.05, raise) + pose.out * 1.0); right.e.rotation.x = pose.re;
      pose.pole = damp(pose.pole, lerp(gl ? -0.3 : -1.05 + (run + (air ? 0.5 : 0)) * 0.42, -1.72, raise), 12, dt); pole.rotation.set(pose.pole, 0, lerp(-0.1, 0, raise) - pose.out * 2.15);
      skirt.scale.set(1 + 0.12 * run + (air ? 0.2 : 0), 1 - (air ? 0.1 : 0), 1 + 0.16 * run + (air ? 0.2 : 0)); skirt.rotation.set(0.16 * run - (air ? THREE.MathUtils.clamp(p.vy * 0.012, -0.12, 0.12) : 0), 0, s * 0.07 * run);
      head.rotation.set(-pose.tilt * 0.8 + raise * 0.42 - (won ? 0.3 * -1 : 0), turn * 0.055, 0); hat.position.y = 0.165 + Math.max(0, air && !gl ? -p.vy * 0.006 : 0) + Math.abs(s) * 0.012 * run; hat.rotation.z = 0.1 + pose.roll * 0.3;
      root.updateMatrixWorld(true); tip.set(0, 1.74, 0).applyMatrix4(pole.matrixWorld); neck.set(0, 1.1, 0.13).applyMatrix4(body.matrixWorld);
      light.position.copy(tip); light.intensity = 9 + 1.1 * Math.sin(time * 13) + 0.8 * Math.sin(time * 21.7) + raise * 8;

      if (first) { first = false; pts.forEach((q, i) => { q.copy(neck).add(v.set(Math.sin(p.yaw), -0.6, Math.cos(p.yaw)).multiplyScalar(i * SEG)); old[i].copy(q); }); trail.reset(tip); lastYaw = p.yaw; }
      acc = Math.min(acc + dt, 0.1);
      while (acc >= 1 / 120) { acc -= 1 / 120; const h = 1 / 120;
        for (let i = 1; i < N; i++) { const q = pts[i]; v.copy(q).sub(old[i]).multiplyScalar(0.968); old[i].copy(q); q.add(v); q.y -= (gl ? 1.6 : 4.4) * h * h * 1.6; const w = (1.4 + Math.sin(time * 3.1 + i * 0.8)) * h * h; q.x += w * 1.5; q.z += w * 0.6 + Math.sin(time * 5.2 + i * 1.3) * h * h * 1.8; }
        for (let k = 0; k < 5; k++) { pts[0].copy(neck); for (let i = 1; i < N; i++) { v.copy(pts[i]).sub(pts[i - 1]); const l = v.length() || 1e-6; v.multiplyScalar((l - SEG) / l); if (i === 1) pts[i].sub(v); else { pts[i].addScaledVector(v, -0.5); pts[i - 1].addScaledVector(v, 0.5); } } }
        for (let i = 2; i < N; i++) { v.copy(pts[i]).sub(pos); const d = Math.hypot(v.x, v.z); if (d < 0.27 && v.y > 0.2 && v.y < 1.3) { pts[i].x += (v.x / (d || 1)) * (0.27 - d); pts[i].z += (v.z / (d || 1)) * (0.27 - d); } if (p.grounded && pts[i].y < pos.y + 0.08) pts[i].y = pos.y + 0.08; }
      }
      for (let i = 0; i < N; i++) { v.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]); side.set(-v.z, 0.0, v.x).normalize().multiplyScalar(0.03).add(neck.set(0, 1, 0).multiplyScalar(0.075)); sp.set([pts[i].x - side.x, pts[i].y - side.y, pts[i].z - side.z, pts[i].x + side.x, pts[i].y + side.y, pts[i].z + side.z], i * 6); }
      sg.attributes.position.needsUpdate = true; sg.computeVertexNormals(); ribbon += dt; while (ribbon >= 1 / 60 - 1e-6) { ribbon -= 1 / 60; trail.push(tip, camera); }
      const g = groundAt(pos.x, pos.z); blot.visible = !!g; if (g) { const h = Math.max(0, pos.y - g.y); blot.position.set(pos.x, g.y + 0.07, pos.z); blot.scale.setScalar(1 + h * 0.07); blot.material.opacity = 0.6 / (1 + h * 0.12); }
    },
  };
}
