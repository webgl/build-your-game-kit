// The only thing that writes the camera. Orbit shots go through the vendored A3 rig; feedback pulses are added on top.
import * as THREE from 'three';
import { A3GameCameraRig, A3GameFeedback } from '../vendor/a3game/engine/game-feel.js';
import { BEACON, groundAt } from '../mechanics/layout.js';

const SHOTS = {
  run: { dist: 7.1, pitch: 0.35, fov: 50, lift: 1.45, side: 0, response: 7.5 },
  glide: { dist: 9.6, pitch: 0.2, fov: 60, lift: 1.1, side: 0, response: 5 },
  light: { dist: 7.7, pitch: 0.08, fov: 47, lift: 2.35, side: 0.62, response: 3.6 },
  fall: { dist: 8.5, pitch: 0.62, fov: 56, lift: 0.4, side: 0, response: 3 },
};
const ease = (t) => t * t * (3 - 2 * t);

export function createCamera(game, controls) {
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1600);
  const rig = new A3GameCameraRig(camera), feedback = new A3GameFeedback({ haptics: false, intensity: 0.8 });
  const now = { ...SHOTS.run, yaw: 0 }, offset = new THREE.Vector3(), focusOffset = new THREE.Vector3(), target = new THREE.Vector3();
  let cut = true, clock = 0, finale = 0, tilt = 0;
  game.on('lamp_lit', () => feedback.trigger({ strength: 0.05, duration: 0.42, fovKick: 2.4 }));
  game.on('beacon_burning', () => feedback.trigger({ strength: 0.12, duration: 0.5, fovKick: 4 }));
  game.on('land', ({ speed }) => { if (speed > 7) feedback.trigger({ strength: Math.min(0.12, speed * 0.008), duration: 0.22, fovKick: 0.6 }); });
  game.on('caught', () => feedback.trigger({ strength: 0.2, duration: 0.4, fovKick: 3 }));
  for (const e of ['started', 'restarted', 'respawn', 'title']) game.on(e, () => { cut = true; finale = 0; });

  return {
    camera, feedback, rig,
    resize(aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); },
    update(dt, pos) {
      clock += dt;
      const p = game.player, look = controls.router;
      if (game.phase === 'title') {
        // The home island against the far lighthouse, drifting slowly.
        const a = Math.sin(clock * 0.09) * 0.1;
        camera.position.set(-3.4 + a * 14, 3.9 + Math.sin(clock * 0.21) * 0.25, 17.8); camera.fov = 46;
        camera.lookAt(3.2 + a * 4, 5.0, -20); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
        cut = true; return;
      }
      if (game.mode === 'finale' || game.phase === 'won') { finale += dt; } else finale = 0;
      const shot = game.mode === 'lighting' ? SHOTS.light : p.y < -4.5 && !p.grounded && !p.gliding ? SHOTS.fall : p.gliding ? SHOTS.glide : SHOTS.run;
      const k = cut ? 1 : 1 - Math.exp(-3.2 * dt);
      for (const key of ['dist', 'pitch', 'fov', 'lift', 'side', 'response']) now[key] += (shot[key] - now[key]) * k;
      const dy = Math.atan2(Math.sin(look.yaw - now.yaw), Math.cos(look.yaw - now.yaw));
      now.yaw += dy * (cut ? 1 : 1 - Math.exp(-11 * dt));
      const yaw = now.yaw + now.side, pitch = THREE.MathUtils.clamp(now.pitch - look.pitch, -0.25, 1.1);
      offset.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(now.dist);
      // Lead the shot a little in the direction of travel so the next island stays in frame.
      focusOffset.set(p.vx * 0.13, now.lift, p.vz * 0.13); offset.y += now.lift;
      target.copy(pos);
      let fov = now.fov, response = now.response;
      if (finale > 0) {
        // Rise from the door to the lamp room, then pull back over the chain of lights.
        const up = ease(Math.min(1, finale / 2.6)), back = ease(Math.min(1, Math.max(0, (finale - 2.6) / 8.5))), a = 0.55 + back * 2.62 + finale * 0.008 + BEACON.yaw;
        target.set(BEACON.x, BEACON.y, BEACON.z);
        const r = 12 + up * 11 + back * 11;
        offset.set(Math.sin(a) * r, 2.4 + up * 5 + back * 13, Math.cos(a) * r);
        focusOffset.set(0, 2.5 + up * 9.5 - back * 0.5, 0); fov = 50 + back * 6; response = 2.6;
        focusOffset.x -= Math.cos(a) * 16 * back; focusOffset.z += Math.sin(a) * 16 * back; // lighthouse to the right, the lit chain across the rest
      }
      rig.setShot({ offset, focusOffset, response, fov });
      const pulse = feedback.update(dt);
      rig.update(dt, target, { ...pulse, reducedMotion: feedback.reducedMotion, cut });
      cut = false;
      const c = camera.position, g = groundAt(c.x, c.z, 0.3);
      if (g && c.y < g.y + 0.55 && c.y > g.y - 6) { c.y = g.y + 0.55; camera.lookAt(rig.focus); camera.updateMatrixWorld(true); }
      tilt += (((p.gliding ? -dy * 0.5 : 0)) - tilt) * (1 - Math.exp(-4 * dt));
      if (!feedback.reducedMotion && Math.abs(tilt) > 1e-4) { camera.rotateZ(tilt); camera.updateMatrixWorld(true); }
    },
  };
}
