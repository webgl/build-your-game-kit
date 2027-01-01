// The astronaut: a small round white suit, gold visor, a loud yellow jetpack, a loose yellow tether, and a staff with a spark of starlight on the end.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { INK, NOISE, SOFT, shared } from './light.js';
import { halo, jet } from './glow.js';
import { createContactShadow } from '../vendor/a3game/engine/visual-kit.js';
import { LAMPS, groundAt } from '../mechanics/layout.js';

const SUIT = '#fbf8f0', SHADE = '#cfcac0', JOINT = '#3a3a42', { yellow: YEL, black: BLACK, dark: DARK, panel: PANEL } = INK, HIP = 0.62;
const lerp = THREE.MathUtils.lerp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), V0 = { vary: 0 };

export function createCharacter(scene, game) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.0 }), gold = new THREE.MeshStandardMaterial({ color: '#ffb52e', roughness: 0.08, metalness: 1, envMapIntensity: 2.2, emissive: '#7a3c00', emissiveIntensity: 0.35 });
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.08;').replace('#include <opaque_fragment>', SOFT); }; // never sinks into a shadow
  const root = new THREE.Group(), squash = new THREE.Group(), lean = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(squash); squash.add(lean); lean.position.y = HIP; lean.add(body);
  const part = (kit, parent, x = 0, y = 0, z = 0, m = mat) => { const o = kit.mesh(m); o.position.set(x, y, z); parent.add(o); return o; };
  // Local forward is -Z, the convention the reference runtime uses. Heights below are measured from the feet, then moved to hang from the hip.
  const at = (y) => y - HIP;
  part(new Kit(1).lathe([[0, 0.58], [0.15, 0.565], [0.235, 0.48], [0.262, 0.34], [0.25, 0.18], [0.235, 0.06], [0.19, -0.02], [0, -0.03]], SUIT, [0, 0, 0], 26, V0).cyl(0.256, 0.25, 0.05, JOINT, [0, 0.1, 0], undefined, 26, V0).box(0.2, 0.15, 0.08, PANEL, [0, 0.33, -0.25]).box(0.05, 0.04, 0.03, YEL, [-0.05, 0.35, -0.295]).box(0.05, 0.04, 0.03, '#ff5a3c', [0.04, 0.35, -0.295]).cyl(0.17, 0.19, 0.06, YEL, [0, 0.585, 0], undefined, 24, V0), body, 0, at(0.52), 0);
  const head = new THREE.Group(); head.position.set(0, at(1.16), 0); body.add(head);
  part(new Kit(3).ball(0.275, SUIT, [0, 0.2, 0], [1, 0.97, 1], 4, V0).add(new THREE.TorusGeometry(0.278, 0.022, 8, 40, Math.PI * 1.25).rotateZ(-Math.PI * 0.125).rotateY(Math.PI / 2), YEL, [0, 0.2, 0.005]).cyl(0.075, 0.075, 0.07, DARK, [0.272, 0.19, 0.02], [0, 0, Math.PI / 2], 16).cyl(0.075, 0.075, 0.07, DARK, [-0.272, 0.19, 0.02], [0, 0, Math.PI / 2], 16).cyl(0.009, 0.012, 0.24, DARK, [0.24, 0.4, 0.04], [0, 0, -0.18], 6), head);
  const blip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.4, 0.3) })); blip.position.set(0.262, 0.53, 0.04); head.add(blip);
  const visor = part(new Kit(4).add(new THREE.SphereGeometry(0.262, 32, 20, Math.PI * 1.17, Math.PI * 0.66, Math.PI * 0.27, Math.PI * 0.42), '#ffffff', [0, 0.2, -0.03], undefined, [1, 0.97, 1.03], V0), head, 0, 0, 0, gold); part(new Kit(14).add(new THREE.TorusGeometry(0.19, 0.022, 8, 34), JOINT, [0, 0.185, -0.2], undefined, [1.06, 0.86, 1]), head); visor.castShadow = false;
  const legs = [-1, 1].map((s) => { const hip = new THREE.Group(); hip.position.set(s * 0.125, at(0.52), 0); body.add(hip); part(new Kit(5).ball(0.115, SUIT, [0, -0.02, 0], 1, 2, V0).cyl(0.112, 0.1, 0.22, SUIT, [0, -0.12, 0], undefined, 16, V0), hip); const knee = new THREE.Group(); knee.position.y = -0.24; hip.add(knee); part(new Kit(6).ball(0.102, JOINT, [0, 0, 0], 1, 2, V0).cyl(0.1, 0.108, 0.15, SUIT, [0, -0.09, 0], undefined, 16, V0).cyl(0.116, 0.116, 0.035, YEL, [0, -0.145, 0], undefined, 18, V0).box(0.2, 0.13, 0.32, SHADE, [0, -0.2, -0.035]).box(0.215, 0.05, 0.34, DARK, [0, -0.255, -0.035]), knee); return { hip, knee }; });
  const arm = (s) => { const g = new THREE.Group(); g.position.set(s * 0.255, at(1.0), 0); body.add(g); part(new Kit(7).ball(0.112, SUIT, [0, 0, 0], 1, 2, V0).cyl(0.098, 0.088, 0.2, SUIT, [0, -0.1, 0], undefined, 16, V0).cyl(0.1, 0.1, 0.035, YEL, [0, -0.09, 0], undefined, 18, V0), g); const e = new THREE.Group(); e.position.y = -0.2; g.add(e); part(new Kit(8).ball(0.088, JOINT, [0, 0, 0], 1, 2, V0).cyl(0.088, 0.094, 0.16, SUIT, [0, -0.09, 0], undefined, 16, V0).cyl(0.1, 0.1, 0.03, DARK, [0, -0.17, 0], undefined, 16, V0).ball(0.088, SHADE, [0, -0.225, 0], 1, 2, V0), e); return { g, e }; };
  const left = arm(-1), right = arm(1);

  // Jetpack: one yellow tank block, with two pods that swing out on arms when it fires.
  const pack = new THREE.Group(); pack.position.set(0, at(0.86), 0.3); body.add(pack);
  part(new Kit(9).box(0.46, 0.56, 0.2, YEL, [0, 0.02, 0.02], undefined, V0).box(0.475, 0.1, 0.215, BLACK, [0, 0.09, 0.02], undefined, V0).box(0.34, 0.12, 0.05, SUIT, [0, 0.2, 0.115], undefined, V0).box(0.12, 0.2, 0.05, DARK, [0, -0.12, 0.115], undefined, V0).cyl(0.075, 0.075, 0.5, SUIT, [-0.15, -0.02, 0.13], undefined, 16, V0).cyl(0.075, 0.075, 0.5, SUIT, [0.15, -0.02, 0.13], undefined, 16, V0).ball(0.075, YEL, [-0.15, 0.23, 0.13], 1, 2, V0).ball(0.075, YEL, [0.15, 0.23, 0.13], 1, 2, V0), pack);
  const pods = [-1, 1].map((s) => { const boom = new THREE.Group(); boom.position.set(s * 0.2, 0.16, 0.02); pack.add(boom); const pod = new Kit(10).rod([0, 0, 0], [s * 0.26, 0.02, 0], 0.032, DARK, 8).add(new THREE.CapsuleGeometry(0.085, 0.24, 6, 16), SUIT, [s * 0.28, -0.02, 0], undefined, 1, V0).cyl(0.09, 0.09, 0.06, YEL, [s * 0.28, 0.03, 0], undefined, 16, V0).lathe([[0.05, 0], [0.1, -0.13], [0.085, -0.13], [0.03, 0]], DARK, [s * 0.28, -0.15, 0], 18); // stub wing
    const w = new THREE.Shape(); w.moveTo(0, 0.1); w.lineTo(0.42, -0.06); w.lineTo(0.42, -0.17); w.lineTo(0, -0.13); pod.add(new THREE.ExtrudeGeometry(w, { depth: 0.03, bevelEnabled: false }).scale(s, 1, 1).translate(s * 0.35, 0, -0.015), YEL, [0, 0, 0], undefined, 1, V0); const m = part(pod, boom); m.material = mat.clone(); m.material.onBeforeCompile = mat.onBeforeCompile; m.material.side = THREE.DoubleSide;
    const f = jet(0.095, 1.35, s * 3 + 5); f.position.set(s * 0.28, -0.27, 0); boom.add(f); const h = halo(0.8, 0.4, '#ffbe4a'); h.position.set(s * 0.28, -0.34, 0); h.visible = false; boom.add(h); return { boom, f, h, s, at: new THREE.Vector3() }; });

  // Staff.
  const staff = new THREE.Group(); right.e.add(staff); staff.position.set(0, -0.225, 0);
  part(new Kit(11).cyl(0.02, 0.024, 1.45, PANEL, [0, 0.36, 0], undefined, 10, V0).cyl(0.032, 0.032, 0.2, DARK, [0, 0, 0], undefined, 12, V0).cyl(0.036, 0.036, 0.05, YEL, [0, 0.98, 0], undefined, 12, V0).cyl(0.05, 0.026, 0.09, DARK, [0, 1.1, 0], undefined, 12, V0), staff);
  const claws = new Kit(13); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; claws.rod([Math.sin(a) * 0.045, 1.13, Math.cos(a) * 0.045], [Math.sin(a) * 0.1, 1.26, Math.cos(a) * 0.1], 0.011, DARK).rod([Math.sin(a) * 0.1, 1.26, Math.cos(a) * 0.1], [Math.sin(a) * 0.05, 1.37, Math.cos(a) * 0.05], 0.01, DARK); } part(claws, staff);
  const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.066, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.75, 0.75) })), glow = halo(0.62, 0.34, '#ffd05a'); spark.position.y = glow.position.y = 1.25; staff.add(spark, glow);
  const light = new THREE.PointLight('#ffcf7a', 6, 8, 1.7); scene.add(light);

  // While a beacon is being lit, a thread of light runs from the staff to its core.
  const uBeam = { value: 0 }, beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 24, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uBeam },
    vertexShader: `uniform float uTime, uBeam; varying float vT; varying vec3 vN, vV; ${NOISE} void main(){ vT = position.y; vec3 q = position; q.xz *= 0.028 + 0.02 * sin(vT * 18.0 - uTime * 26.0) * 0.6; float loose = sin(vT * 3.1416) * 0.13; q.x += (vnoise(vec2(vT * 5.0, uTime * 6.0)) - 0.5) * loose; q.z += (vnoise(vec2(vT * 5.0 + 9.0, uTime * 6.0)) - 0.5) * loose; vec4 mv = modelViewMatrix * vec4(q, 1.0); vN = normalize(normalMatrix * vec3(position.x, 0.0, position.z)); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform float uBeam; varying float vT; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.4); gl_FragColor = vec4(vec3(1.0, 0.80, 0.36) * 1.5, e * smoothstep(uBeam, uBeam - 0.12, vT) * smoothstep(0.0, 0.05, vT) * step(0.001, uBeam)); }' })); beam.frustumCulled = false; beam.visible = false; scene.add(beam);

  // Tether: a verlet rope drawn as a round cord with a clip on the end. Low gravity, so it floats.
  const N = 15, SEG = 0.105, SIDES = 6, pts = Array.from({ length: N }, () => new THREE.Vector3()), old = pts.map((p) => p.clone()), tg = new THREE.BufferGeometry(), tp = new Float32Array(N * SIDES * 3), tn = new Float32Array(N * SIDES * 3), idx = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES; idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(tn, 3)); tg.setIndex(idx); const cord = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: YEL, roughness: 0.55, emissive: '#c98a00', emissiveIntensity: 0.1, side: THREE.DoubleSide })); cord.material.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', SOFT); }; cord.frustumCulled = false; cord.castShadow = true; scene.add(cord);
  const clip = new Kit(12).torus(0.045, 0.014, PANEL, [0, 0, 0], undefined, Math.PI * 2, 16).mesh(mat); scene.add(clip);
  const blot = createContactShadow({ radius: 0.6, opacity: 0.6, color: '#000000' }); blot.renderOrder = 2; blot.material.polygonOffset = true; blot.material.polygonOffsetFactor = -4; scene.add(blot);

  const tip = new THREE.Vector3(), neck = new THREE.Vector3(), v = new THREE.Vector3(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), t0 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), goal = new THREE.Vector3(), pose = { lx: 0, rx: 0, le: 0, re: 0, lz: 0, rz: 0, tilt: 0, roll: 0, squash: 0, sv: 0, open: 0, ov: 0, run: 0, staff: -0.9, sz: 0, burn: 0 };
  let first = true, acc = 0, lastYaw = 0, turn = 0, raise = 0, wave = 0, kick = 0;
  game.on('land', ({ speed }) => { pose.sv -= Math.min(5.5, 1.2 + speed * 0.4); }); game.on('jump', () => { pose.sv += 4.2; kick = 1; });
  for (const e of ['started', 'restarted', 'respawn', 'title']) game.on(e, () => { first = true; });

  return {
    root, tip, neck, light, pods, get burn() { return pose.burn; },
    update(dt, pos, time) {
      const p = game.player, lighting = game.mode === 'lighting', busy = lighting || (game.mode === 'finale' && game.modeTime < 1.2), won = game.beacon.burning;
      const yawDiff = Math.atan2(Math.sin(p.yaw - lastYaw), Math.cos(p.yaw - lastYaw)); lastYaw = p.yaw; turn = damp(turn, dt ? THREE.MathUtils.clamp(yawDiff / dt, -4, 4) : 0, 8, dt);
      root.position.copy(pos); root.rotation.y = p.yaw;
      const speed = p.grounded ? Math.min(1, p.speed / 5.9) : 0; pose.run = damp(pose.run, speed, 12, dt); const ph = p.stride * Math.PI, s = Math.sin(ph), run = pose.run, air = !p.grounded, gl = p.gliding;
      raise = damp(raise, busy ? 1 : 0, busy ? 13 : 6, dt); wave = damp(wave, won ? 1 : 0, 4, dt); kick = Math.max(0, kick - dt * 3.2);
      pose.sv += (-pose.squash * 260 - pose.sv * 17) * dt; pose.squash = THREE.MathUtils.clamp(pose.squash + pose.sv * dt, -0.28, 0.24); squash.scale.set(1 - pose.squash * 0.5, 1 + pose.squash, 1 - pose.squash * 0.5);
      pose.ov += ((gl ? 1 : 0) - pose.open) * 190 * dt; pose.ov *= Math.exp(-(gl ? 15 : 22) * dt); pose.open = THREE.MathUtils.clamp(pose.open + pose.ov * dt, 0, 1.15); pose.burn = damp(pose.burn, gl ? 1 : kick * 0.55, gl ? 14 : 18, dt);
      // Under thrust the whole body tips forward from the hip and the legs trail.
      pose.tilt = damp(pose.tilt, gl ? -0.72 : air ? (p.vy > 0 ? -0.2 : 0.08) : -0.22 * run, gl ? 6 : 9, dt); pose.roll = damp(pose.roll, THREE.MathUtils.clamp(turn * (gl ? 0.2 : 0.065), -0.45, 0.45), 6, dt); lean.rotation.set(pose.tilt, 0, pose.roll + (gl ? 0.05 * Math.sin(time * 1.9) : 0));
      const breathe = Math.sin(time * 1.9) * 0.012 * (1 - run); body.position.y = Math.abs(Math.cos(ph)) * 0.12 * run + breathe; body.rotation.y = s * 0.13 * run;
      legs.forEach((l, i) => { const q = i ? 1 : -1, sw = s * q; let hip = sw * 1.05 * run + 0.12 * run, knee = -Math.max(0, Math.cos(ph) * q) * 1.45 * run - 0.1 * run;
        if (gl) { hip = 0.12 - i * 0.26 + Math.sin(time * 2.3 + i * 1.7) * 0.1; knee = -0.42 - i * 0.3 + Math.sin(time * 2.0 + i) * 0.1; } else if (air) { hip = i ? 0.8 : -0.45; knee = i ? -1.05 : -0.6; }
        l.hip.rotation.x = damp(l.hip.rotation.x, hip, air ? 10 : 26, dt); l.knee.rotation.x = damp(l.knee.rotation.x, knee, air ? 10 : 26, dt); });
      const la = gl ? 0.55 : air ? 0.9 : -s * 0.9 * run + breathe * 3; pose.lx = damp(pose.lx, la + wave * 2.5, 14, dt); pose.le = damp(pose.le, gl ? 0.35 : 0.3 + 0.75 * run, 14, dt); pose.lz = damp(pose.lz, gl ? -0.85 : air ? -0.75 : -0.2, 12, dt); left.g.rotation.set(pose.lx, 0, pose.lz + wave * 0.3 * Math.sin(time * 8)); left.e.rotation.x = pose.le;
      const ra = gl ? 0.75 : air ? 0.6 : 0.42 + s * 0.3 * run; pose.rx = damp(pose.rx, lerp(ra, 2.0, raise), 14, dt); pose.re = damp(pose.re, lerp(gl ? 0.3 : 0.85, 0.2, raise), 14, dt); pose.rz = damp(pose.rz, gl ? 0.8 : air ? 0.4 : 0.2, 12, dt); right.g.rotation.set(pose.rx, 0, lerp(pose.rz, 0.05, raise)); right.e.rotation.x = pose.re;
      pose.staff = damp(pose.staff, lerp(gl ? -1.5 : -1.0 + (run + (air ? 0.4 : 0)) * 0.4, -1.72, raise), 12, dt); pose.sz = damp(pose.sz, gl ? -0.35 : -0.14, 10, dt); staff.rotation.set(pose.staff, 0, lerp(pose.sz, 0, raise));
      head.rotation.set(-pose.tilt * 0.78 + raise * 0.34 + (won ? 0.5 * wave : 0), turn * 0.055, 0); blip.scale.setScalar(0.85 + 0.25 * Math.sin(time * 2.4));
      pods.forEach((o) => { o.boom.rotation.set(0, 0, o.s * (-1.15 + 1.15 * pose.open)); o.boom.scale.setScalar(0.62 + 0.38 * Math.min(1, pose.open)); o.f.userData.set(pose.burn * (0.93 + 0.07 * Math.sin(time * 19 + o.s))); o.h.visible = pose.burn > 0.03; o.h.material.opacity = 0.4 * pose.burn; });
      root.updateMatrixWorld(true); tip.set(0, 1.25, 0).applyMatrix4(staff.matrixWorld); neck.set(0.17, at(0.66), 0.34).applyMatrix4(body.matrixWorld); pods.forEach((o) => { o.at.set(o.s * 0.28, -0.4, 0).applyMatrix4(o.boom.matrixWorld); });
      spark.scale.setScalar(1 + 0.08 * Math.sin(time * 6) + raise * 0.5); spark.rotation.set(time, time * 1.3, 0); glow.scale.setScalar(0.62 + raise * 0.5);
      if (pose.burn > 0.3 && !busy) { light.position.copy(pods[0].at).add(pods[1].at).multiplyScalar(0.5); light.position.y -= 0.35; light.intensity = 3 + 9 * pose.burn; } else { light.position.copy(tip); light.intensity = 3 + 0.2 * Math.sin(time * 6) + raise * 4; }

      const reach = lighting ? THREE.MathUtils.clamp((game.modeTime - 0.16) / 0.36, 0, 1) * (1 - THREE.MathUtils.smoothstep(game.modeTime, 0.72, 1.0)) : 0; beam.visible = reach > 0.001; if (beam.visible) { const l = LAMPS[game.target]; goal.set(l.x, l.y + 3.96, l.z).sub(tip); const d = goal.length(); beam.position.copy(tip); beam.quaternion.setFromUnitVectors(up, goal.multiplyScalar(1 / d)); beam.scale.set(1, d, 1); uBeam.value = reach * 1.12; }

      if (first) { first = false; pts.forEach((q, i) => { q.copy(neck).add(v.set(Math.sin(p.yaw) + 0.3 * Math.cos(p.yaw), -0.25, Math.cos(p.yaw) - 0.3 * Math.sin(p.yaw)).multiplyScalar(i * SEG)); old[i].copy(q); }); lastYaw = p.yaw; }
      acc = Math.min(acc + dt, 0.1);
      while (acc >= 1 / 120) { acc -= 1 / 120; const h = 1 / 120;
        for (let i = 1; i < N; i++) { const q = pts[i]; v.copy(q).sub(old[i]).multiplyScalar(0.976); old[i].copy(q); q.add(v); q.y -= (gl ? 0.7 : 1.7) * h * h; q.x += Math.sin(time * 1.6 + i * 0.5) * h * h * 1.1; q.y += Math.sin(time * 2.1 + i * 0.7) * h * h * 1.3; q.z += Math.cos(time * 1.3 + i * 0.6) * h * h * 1.1; }
        for (let k = 0; k < 6; k++) { pts[0].copy(neck); for (let i = 1; i < N; i++) { v.copy(pts[i]).sub(pts[i - 1]); const l = v.length() || 1e-6; v.multiplyScalar((l - SEG) / l); if (i === 1) pts[i].sub(v); else { pts[i].addScaledVector(v, -0.5); pts[i - 1].addScaledVector(v, 0.5); } } }
        for (let i = 2; i < N; i++) { v.copy(pts[i]).sub(pos); const d = Math.hypot(v.x, v.z); if (d < 0.34 && v.y > 0.1 && v.y < 1.5) { pts[i].x += (v.x / (d || 1)) * (0.34 - d); pts[i].z += (v.z / (d || 1)) * (0.34 - d); } if (p.grounded && pts[i].y < pos.y + 0.06) pts[i].y = pos.y + 0.06; }
      }
      for (let i = 0; i < N; i++) { t0.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); a1.crossVectors(t0, up); if (a1.lengthSq() < 1e-6) a1.set(1, 0, 0); a1.normalize(); a2.crossVectors(t0, a1); for (let j = 0; j < SIDES; j++) { const a = j / SIDES * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), o = (i * SIDES + j) * 3; tn[o] = a1.x * c + a2.x * q; tn[o + 1] = a1.y * c + a2.y * q; tn[o + 2] = a1.z * c + a2.z * q; tp[o] = pts[i].x + tn[o] * 0.021; tp[o + 1] = pts[i].y + tn[o + 1] * 0.021; tp[o + 2] = pts[i].z + tn[o + 2] * 0.021; } }
      tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = true; clip.position.copy(pts[N - 1]).addScaledVector(t0, 0.05); clip.quaternion.setFromUnitVectors(up, t0);
      const g = groundAt(pos.x, pos.z); blot.visible = !!g; if (g) { const h = Math.max(0, pos.y - g.y); blot.position.set(pos.x, g.y + 0.05, pos.z); blot.scale.setScalar(1 + h * 0.07); blot.material.opacity = 0.62 / (1 + h * 0.12); }
    },
  };
}
