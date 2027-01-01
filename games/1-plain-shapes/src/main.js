import * as THREE from 'three';
import { LamplighterGame, STEP } from './mechanics/game.js';
import { SPAWN } from './mechanics/layout.js';
import { Autopilot } from './mechanics/autopilot.js';
import { SENSITIVITY, createControls, domHands } from './mechanics/controls.js';
import { createCamera } from './view/camera.js';
import { createWhitebox } from './view/whitebox.js';
import { createHud } from './ui/hud.js';
const q = new URLSearchParams(location.search), demo = q.get('demo') === '1', stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true }); stage.append(renderer.domElement);
const scene = new THREE.Scene(), game = new LamplighterGame(), controls = createControls(renderer.domElement);
const cam = createCamera(game, controls), view = createWhitebox(scene, game), hud = createHud(document.getElementById('hud'), game, { visible: q.get('hud') !== '0' });
const resize = () => { renderer.setSize(innerWidth, innerHeight); cam.resize(innerWidth / innerHeight); }; addEventListener('resize', resize); resize();
const face = () => controls.router.setLook(game.player.yaw, 0); for (const e of ['started', 'restarted', 'respawn']) game.on(e, face);
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Enter' && game.phase === 'title') { game.command('start'); controls.frame(); }
  else if (e.code === 'KeyR' && (game.phase === 'won' || game.paused)) game.command('restart');
  else if (e.code === 'Escape' || e.code === 'KeyP') game.command('pause');
});
let bot = null;
const attachBot = () => { bot = demo ? new Autopilot(game, domHands(renderer.domElement), SENSITIVITY) : null; };
game.on('restarted', attachBot);
if (demo) { game.command('start'); attachBot(); }
globalThis.__A3GAME_GAME__ = { getState: () => game.getState(), game };
let lastYaw = 0, idle = 0;
function assist(input) {
  const r = controls.router; idle = Math.abs(r.yaw - lastYaw) > 1e-9 ? 0 : idle + STEP;
  if (idle > 0.9 && game.player.speed > 2 && input.moveX && input.moveY >= 0) { const d = Math.atan2(Math.sin(game.player.yaw - r.yaw), Math.cos(game.player.yaw - r.yaw)); r.setLook(r.yaw + d * 0.9 * STEP, r.pitch * (1 - 0.5 * STEP)); }
  lastYaw = r.yaw;
}

let last = null, acc = 0; const prev = new THREE.Vector3(), pos = new THREE.Vector3();
function frame(t) {
  requestAnimationFrame(frame); const dt = last === null ? 0 : Math.min(0.1, (t - last) / 1000); last = t; acc += dt;
  while (acc >= STEP - 1e-7) { acc -= STEP; const p = game.player; prev.set(p.x, p.y, p.z); bot?.step(STEP, controls.router.yaw); const input = controls.frame(); game.step(input); if (game.phase === 'playing') assist(input); }
  const p = game.player; pos.set(p.x, p.y, p.z); if (prev.distanceToSquared(pos) < 1) pos.lerpVectors(prev, pos, Math.max(0, acc / STEP));
  view.update(dt, pos); cam.update(dt, pos); hud.update(dt); renderer.render(scene, cam.camera);
}
requestAnimationFrame(frame);
