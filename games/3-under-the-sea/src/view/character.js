// The diver: yellow suit, round copper helmet with a lamp on top, twin tanks, heavy boots, and a rod with a live pearl for waking the lanterns.
import * as THREE from 'three';
import { Kit, taper } from './kit.js';
import { halo, pearlMaterial } from './lamps.js';
import { createJelly } from './jelly.js';
import { SEA, v3 } from './light.js';
import { A3GameTrailRibbon } from '../vendor/a3game/engine/vfx-kit.js';
import { createContactShadow } from '../vendor/a3game/engine/visual-kit.js';
import { groundAt } from '../mechanics/layout.js';

const SUIT = '#ffc400', SUIT2 = '#ff9d00', COPPER = '#e07f3c', BRASS = '#ffcf6b', LEAD = '#28324a', GLOVE = '#c2412a', TANK = '#f3f0e6';
const lerp = THREE.MathUtils.lerp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createCharacter(scene, game) {
  // The water is dark; a little light of its own and a teal edge keep the small figure clear from any side.
  const edged = (m, own) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${own.toFixed(2)} + ${v3(SEA.glow)} * pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0) * 0.55;`); }; m.customProgramCacheKey = () => `sea-diver-${own}`; return m; };
  const cloth = edged(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), 0.3), metal = edged(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45 }), 0.26), root = new THREE.Group(), lean = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(lean); lean.add(body);
  const part = (kit, parent, x = 0, y = 0, z = 0, m = cloth) => { const o = kit.mesh(m); o.position.set(x, y, z); parent.add(o); return o; };
  const glass = (color, power) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
  // Local forward is -Z, the convention the reference runtime uses.
  part(new Kit(1).lathe([[0, 0.6], [0.16, 0.59], [0.225, 0.5], [0.245, 0.34], [0.235, 0.2], [0.255, 0.08], [0.25, -0.04], [0.17, -0.12], [0, -0.14]], SUIT, [0, 0, 0], 22, { vary: 0, shade: 0.12 }).add(new THREE.TorusGeometry(0.242, 0.014, 6, 24), SUIT2, [0, 0.3, 0], [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.236, 0.014, 6, 24), SUIT2, [0, 0.42, 0], [Math.PI / 2, 0, 0]), body, 0, 0.52, 0);
  const belt = new Kit(2).cyl(0.262, 0.266, 0.085, LEAD, [0, 0.1, 0], undefined, 22); for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7 + 0.45; belt.box(0.11, 0.12, 0.07, '#8492ab', [Math.sin(a) * 0.268, 0.1, Math.cos(a) * 0.268], [0, a, 0]); }
  belt.lathe([[0.17, 0.66], [0.3, 0.55], [0.325, 0.49], [0.3, 0.47], [0.15, 0.52]], COPPER, [0, 0, 0], 26); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; belt.ball(0.024, BRASS, [Math.sin(a) * 0.3, 0.535, Math.cos(a) * 0.3], 1, 1); } part(belt, body, 0, 0.52, 0, metal);
  const head = new THREE.Group(); head.position.set(0, 1.2, 0); body.add(head); const R = 0.315, HY = 0.19;
  const helm = new Kit(3).add(new THREE.SphereGeometry(R, 32, 24), COPPER, [0, HY, 0], undefined, [1, 0.98, 1], { vary: 0, shade: 0.12 }).cyl(0.225, 0.25, 0.1, BRASS, [0, -0.09, 0], undefined, 26).add(new THREE.TorusGeometry(R * 1.004, 0.017, 6, 40), BRASS, [0, HY, 0], [0, Math.PI / 2, 0]).add(new THREE.TorusGeometry(R * 1.004, 0.017, 6, 40), BRASS, [0, HY + 0.02, 0], [Math.PI / 2, 0, 0]);
  const ring = (dir, r) => { const d = new THREE.Vector3(...dir).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d)); return { at: (q) => [d.x * q, HY + d.y * q, d.z * q], rot: [e.x, e.y, e.z], r }; };
  const front = ring([0, -0.02, -1], 0.17), sides = [ring([1, 0.05, -0.28], 0.1), ring([-1, 0.05, -0.28], 0.1), ring([0, 0.42, 1], 0.085)], panes = new Kit(4);
  for (const w of [front, ...sides]) { helm.add(new THREE.TorusGeometry(w.r, 0.032, 8, 26), BRASS, w.at(R * (w === front ? 0.93 : 0.965)), w.rot); panes.add(new THREE.SphereGeometry(w.r * 0.98, 20, 14), '#ffffff', w.at(R * (w === front ? 0.86 : 0.92)), w.rot, [1, 1, 0.42], { vary: 0 }); }
  helm.cyl(0.05, 0.06, 0.08, BRASS, [0, HY + R + 0.015, 0], undefined, 12).cyl(0.075, 0.06, 0.13, BRASS, [0, HY + R + 0.075, -0.045], [Math.PI / 2, 0, 0], 16).cyl(0.045, 0.045, 0.1, BRASS, [0.16, HY - 0.02, 0.27], [Math.PI / 2, 0, 0.0], 10).ball(0.05, '#3a2a30', [0.155, HY - 0.02, 0.33], 1, 1); part(helm, head, 0, 0, 0, metal);
  const face = part(panes, head, 0, 0, 0, glass('#7ff6ff', 0.8)); face.castShadow = false; const bulb = part(new Kit(4).ball(0.068, '#ffffff', [0, HY + R + 0.075, -0.115], [1, 1, 0.6], 2, { vary: 0 }), head, 0, 0, 0, glass('#eaffff', 2.6)); bulb.castShadow = false;
  // Twin tanks carry a bright strip each: from behind, this is the diver's signature.
  const pack = new Kit(5); for (const s of [-1, 1]) pack.add(new THREE.CapsuleGeometry(0.098, 0.34, 6, 16), TANK, [s * 0.108, 0.3, 0.315], undefined, 1, { vary: 0 }).cyl(0.102, 0.102, 0.045, GLOVE, [s * 0.108, 0.42, 0.315], undefined, 16).cyl(0.102, 0.102, 0.03, GLOVE, [s * 0.108, 0.17, 0.315], undefined, 16).cyl(0.03, 0.036, 0.09, BRASS, [s * 0.108, 0.6, 0.315], undefined, 8); pack.cyl(0.022, 0.022, 0.2, BRASS, [0, 0.62, 0.315], [0, 0, Math.PI / 2], 8).box(0.32, 0.07, 0.1, LEAD, [0, 0.3, 0.24]).add(taper([[0.05, 0.63, 0.33], [0.2, 0.74, 0.42], [0.24, 0.86, 0.38], [0.155, 0.86, 0.3]], () => 0.028, 12, 8), '#2b3350'); part(pack, body, 0, 0.48, 0, metal);
  const strips = part(new Kit(6).box(0.034, 0.17, 0.02, '#ffffff', [-0.108, 0.295, 0.41], undefined, { vary: 0 }).box(0.034, 0.17, 0.02, '#ffffff', [0.108, 0.295, 0.41], undefined, { vary: 0 }), body, 0, 0.48, 0, glass('#35ffd6', 1.5)); strips.castShadow = false;
  const legs = [-1, 1].map((s) => { const hip = new THREE.Group(); hip.position.set(s * 0.12, 0.5, 0); body.add(hip); part(new Kit(5).cyl(0.105, 0.09, 0.27, SUIT, [0, -0.11, 0], undefined, 14, { vary: 0 }), hip); const knee = new THREE.Group(); knee.position.y = -0.24; hip.add(knee); part(new Kit(6).ball(0.092, SUIT2, [0, 0, 0], 1, 2, { vary: 0 }).cyl(0.09, 0.098, 0.17, SUIT, [0, -0.08, 0], undefined, 14, { vary: 0 }), knee); part(new Kit(6).cyl(0.105, 0.105, 0.045, BRASS, [0, -0.135, 0], undefined, 16).box(0.185, 0.11, 0.31, LEAD, [0, -0.2, -0.045]).box(0.2, 0.05, 0.34, '#4a3a3c', [0, -0.243, -0.045]).box(0.17, 0.02, 0.05, '#8d99b0', [0, -0.267, 0.05]).box(0.17, 0.02, 0.05, '#8d99b0', [0, -0.267, -0.04]).box(0.17, 0.02, 0.05, '#8d99b0', [0, -0.267, -0.13]).ball(0.09, BRASS, [0, -0.185, -0.15], [1, 0.72, 0.8], 2), knee, 0, 0, 0, metal); return { hip, knee }; });
  const arm = (s) => { const g = new THREE.Group(); g.position.set(s * 0.235, 1.01, 0); body.add(g); part(new Kit(7).ball(0.105, SUIT, [0, 0, 0], 1, 2, { vary: 0 }).cyl(0.092, 0.082, 0.2, SUIT, [0, -0.1, 0], undefined, 14, { vary: 0 }).ball(0.084, SUIT2, [0, -0.2, 0], 1, 2, { vary: 0 }), g); const e = new THREE.Group(); e.position.y = -0.2; g.add(e); part(new Kit(8).cyl(0.082, 0.09, 0.16, SUIT, [0, -0.08, 0], undefined, 14, { vary: 0 }).cyl(0.098, 0.098, 0.045, LEAD, [0, -0.165, 0], undefined, 14).ball(0.09, GLOVE, [0, -0.235, 0], [1, 1.05, 1], 2), e); return { g, e }; };
  const left = arm(-1), right = arm(1);

  const pole = new THREE.Group(); right.e.add(pole); pole.position.set(0, -0.23, 0);
  const rod = new Kit(9).cyl(0.018, 0.022, 1.9, '#c98b4a', [0, 0.48, 0], undefined, 8).cyl(0.034, 0.034, 0.1, BRASS, [0, 1.38, 0], undefined, 10); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); rod.add(taper([[c * 0.03, 1.4, s * 0.03], [c * 0.15, 1.5, s * 0.15], [c * 0.15, 1.66, s * 0.15], [c * 0.05, 1.8, s * 0.05]], () => 0.013, 8, 5), BRASS); } part(rod, pole, 0, 0, 0, metal);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 14), pearlMaterial('#6fffe6', 4)); pearl.position.y = 1.59; pole.add(pearl); const glow = halo(1.3, 0.24, '#8dfff0'); glow.position.y = 1.59; pole.add(glow);
  const light = new THREE.PointLight('#8ffcf0', 9, 10, 1.5); scene.add(light);

  // The helmet lamp throws a cone through the water and a real pool of light on the sand ahead.
  const spot = new THREE.SpotLight('#dffbff', 11, 22, 0.42, 0.75, 1.35); scene.add(spot, spot.target); const beamGeo = new THREE.CylinderGeometry(0.07, 2.0, 6.4, 40, 1, true).translate(0, -3.2, 0).rotateX(Math.PI / 2); // opens towards -Z
  const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uPower: { value: 1 } }, vertexShader: 'varying float vA; varying vec3 vN, vV; void main(){ vA = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uPower; varying float vA; varying vec3 vN, vV; void main(){ float e = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.6); gl_FragColor = vec4(0.72, 1.0, 1.0, vA * vA * e * uPower * 0.3); }' })); beam.renderOrder = 5; head.add(beam); beam.position.set(0, HY + R + 0.075, -0.13); beam.rotation.x = -0.2;

  const jelly = createJelly(scene), jv = new THREE.Vector3(), jp = new THREE.Vector3(), lag = new THREE.Vector3(); let hold = 0, hv = 0, gone = 9;
  const trail = new A3GameTrailRibbon({ segments: 22, width: 0.075, color: '#8dfff0', endColor: '#1d6cff', opacity: 0.4 }); scene.add(trail.object3D);
  const blot = createContactShadow({ radius: 0.62, opacity: 0.55, color: '#020a1c' }); blot.renderOrder = 2; scene.add(blot);

  const tip = new THREE.Vector3(), vent = new THREE.Vector3(), v = new THREE.Vector3(), pose = { lx: 0, rx: 0, lz: 0, le: 0, re: 0, tilt: 0, roll: 0, squash: 0, sv: 0, run: 0, pole: 0, out: 0 };
  let first = true, ribbon = 0, lastYaw = 0, turn = 0, raise = 0, wave = 0;
  game.on('land', ({ speed }) => { pose.sv -= Math.min(4.6, 1.0 + speed * 0.36); }); game.on('jump', () => { pose.sv += 3.8; });
  game.on('glide_start', () => { const p = game.player; jp.set(p.x - p.vx * 0.22, p.y + 3.0, p.z - p.vz * 0.22); jv.set(p.vx, -2, p.vz); hold = 0.35; hv = 0; gone = 0; });
  for (const e of ['started', 'restarted', 'respawn', 'title']) game.on(e, () => { first = true; gone = 9; });

  return {
    root, tip, vent, trail, light, jelly,
    update(dt, pos, time, camera) {
      const p = game.player, busy = game.mode === 'lighting' || (game.mode === 'finale' && game.modeTime < 1.2), won = game.beacon.burning;
      const yawDiff = Math.atan2(Math.sin(p.yaw - lastYaw), Math.cos(p.yaw - lastYaw)); lastYaw = p.yaw; turn = damp(turn, dt ? THREE.MathUtils.clamp(yawDiff / dt, -4, 4) : 0, 8, dt);
      root.position.copy(pos); root.rotation.y = p.yaw;
      const speed = p.grounded ? Math.min(1, p.speed / 5.9) : 0; pose.run = damp(pose.run, speed, 12, dt); const ph = p.stride * Math.PI, s = Math.sin(ph), run = pose.run, air = !p.grounded, gl = p.gliding;
      raise = damp(raise, busy ? 1 : 0, busy ? 13 : 6, dt); wave = damp(wave, won ? 1 : 0, 4, dt);
      pose.sv += (-pose.squash * 200 - pose.sv * 13) * dt; pose.squash = THREE.MathUtils.clamp(pose.squash + pose.sv * dt, -0.3, 0.28); lean.scale.set(1 - pose.squash * 0.55, 1 + pose.squash, 1 - pose.squash * 0.55);
      pose.tilt = damp(pose.tilt, gl ? -0.3 : air ? (p.vy > 0 ? -0.2 : 0.08) : -0.3 * run, 7, dt); pose.roll = damp(pose.roll, THREE.MathUtils.clamp(turn * (gl ? 0.16 : 0.07), -0.4, 0.4), 6, dt); lean.rotation.set(pose.tilt, 0, pose.roll + (gl ? 0.06 * Math.sin(time * 1.6) : 0));
      const breathe = Math.sin(time * 1.9) * 0.014 * (1 - run); body.position.y = Math.abs(Math.cos(ph)) * 0.12 * run + breathe; body.rotation.y = s * 0.15 * run; body.rotation.z = s * 0.05 * run;
      legs.forEach((l, i) => { const q = i ? 1 : -1, sw = s * q; let hip = sw * 1.05 * run + 0.12 * run, knee = -Math.max(0, Math.cos(ph) * q) * 1.5 * run - 0.12 * run;
        if (gl) { hip = -0.15 + Math.sin(time * 4.2 + i * Math.PI) * 0.34; knee = -0.42 + Math.sin(time * 4.2 + i * Math.PI - 1.1) * 0.24; } else if (air) { hip = i ? 0.75 : -0.5; knee = i ? -1.0 : -0.55; }
        l.hip.rotation.x = damp(l.hip.rotation.x, hip, air ? 11 : 26, dt); l.knee.rotation.x = damp(l.knee.rotation.x, knee, air ? 11 : 26, dt); });
      // Arms: the left reaches up for the jellyfish, the right always minds the pearl.
      const la = gl ? 2.9 : air ? 0.9 : -s * 0.95 * run + breathe * 3, le = gl ? 0.1 : 0.25 + 0.7 * run; pose.lx = damp(pose.lx, la + wave * 2.6, 15, dt); pose.le = damp(pose.le, le, 14, dt); pose.lz = damp(pose.lz, gl ? 0.05 : air ? -0.7 : -0.2, 12, dt); left.g.rotation.set(pose.lx, 0, pose.lz + wave * 0.25 * Math.sin(time * 6)); left.e.rotation.x = pose.le;
      const ra = gl ? 0.1 : air ? 0.5 : 0.42 + s * 0.3 * run; pose.rx = damp(pose.rx, lerp(ra, 2.0, raise), 14, dt); pose.re = damp(pose.re, lerp(gl ? 0.25 : 0.85, 0.2, raise), 14, dt); pose.out = damp(pose.out, gl ? 1 : 0, 9, dt); right.g.rotation.set(pose.rx, 0, lerp(0.2, 0.05, raise) + pose.out * 1.0); right.e.rotation.x = pose.re;
      pose.pole = damp(pose.pole, lerp(gl ? -0.3 : -1.05 + (run + (air ? 0.5 : 0)) * 0.42, -1.72, raise), 12, dt); pole.rotation.set(pose.pole, 0, lerp(-0.16, 0, raise) - pose.out * 2.15);
      head.rotation.set(-pose.tilt * 0.8 + raise * 0.42 + (won ? 0.3 : 0), turn * 0.07, 0); head.position.y = 1.2 + 0.012 * Math.abs(s) * run;
      root.updateMatrixWorld(true); tip.set(0, 1.62, 0).applyMatrix4(pole.matrixWorld); vent.set(0.16, HY + 0.12, 0.26).applyMatrix4(head.matrixWorld);
      light.position.copy(tip); light.intensity = 2.4 + 0.2 * Math.sin(time * 2.1) + raise * 3; glow.material.opacity = 0.24 + raise * 0.2;
      spot.position.set(0, HY + R + 0.1, -0.2).applyMatrix4(head.matrixWorld); spot.target.position.set(0, -1.6, -7).applyMatrix4(head.matrixWorld); spot.target.updateMatrixWorld(); beam.material.uniforms.uPower.value = damp(beam.material.uniforms.uPower.value, gl ? 0.75 : 1, 5, dt);

      // The jellyfish: a spring brings it over the diver's hands, then it lets go and rises out of the light.
      if (gone < 3) { gone = gl ? 0 : gone + dt; hv += ((gl ? 1 : 0.7) - hold) * 120 * dt; hv *= Math.exp(-13 * dt); hold += hv * dt;
        if (gl) { v.set(pos.x - Math.sin(p.yaw) * 0.12, pos.y + 2.72, pos.z - Math.cos(p.yaw) * 0.12); jp.lerp(v, 1 - Math.exp(-22 * dt)); jv.set(p.vx, p.vy, p.vz); } else { jv.x *= Math.exp(-1.6 * dt); jv.z *= Math.exp(-1.6 * dt); jv.y = damp(jv.y, 6.5, 5, dt); jp.addScaledVector(jv, dt); }
        const beat = Math.pow(0.5 + 0.5 * Math.sin(time * 5.0), 2.2); jelly.uniforms.uBeat.value = beat; lag.set(-jv.x * 0.15, Math.max(0, -jv.y) * 0.18, -jv.z * 0.15); jelly.uniforms.uLag.value.lerp(lag, 1 - Math.exp(-5 * dt)); jelly.g.position.copy(jp); jelly.g.position.y += 0.07 * beat; jelly.g.rotation.set(jv.z * 0.022, 0, -jv.x * 0.022); jelly.g.scale.setScalar(Math.max(0.05, hold) * 1.02); jelly.alpha = (1 - THREE.MathUtils.smoothstep(gone, 0.12, 0.8)) * THREE.MathUtils.smoothstep(camera.position.distanceTo(jp), gl ? 1.0 : 3.5, gl ? 3.0 : 6.5); jelly.g.visible = gone < 0.8; } else jelly.g.visible = false;

      if (first) { first = false; trail.reset(tip); lastYaw = p.yaw; }
      ribbon += dt; while (ribbon >= 1 / 60 - 1e-6) { ribbon -= 1 / 60; trail.push(tip, camera); }
      const g = groundAt(pos.x, pos.z); blot.visible = !!g; if (g) { const h = Math.max(0, pos.y - g.y); blot.position.set(pos.x, g.y + 0.07, pos.z); blot.scale.setScalar(1 + h * 0.07); blot.material.opacity = 0.6 / (1 + h * 0.12); }
    },
  };
}
