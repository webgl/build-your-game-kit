import * as THREE from 'three';
import { LamplighterGame, STEP } from './mechanics/game.js';
import { Autopilot } from './mechanics/autopilot.js';
import { SENSITIVITY, createControls, domHands } from './mechanics/controls.js';
import { createFillLight, createSunLight } from './vendor/a3game/engine/visual-kit.js';
import { SEA, SUN, shared } from './view/light.js';
import { createSky } from './view/sky.js';
import { createIslands } from './view/islands.js';
import { createLighthouse, createProps } from './view/props.js';
import { createLamps } from './view/lamps.js';
import { createCharacter } from './view/character.js';
import { createShades } from './view/shades.js';
import { createEffects } from './view/effects.js';
import { createLife } from './view/life.js';
import { createCamera } from './view/camera.js';
import { createPost } from './view/post.js';
import { createAudio } from './view/audio.js';
import { createHud } from './ui/hud.js';

const query = new URLSearchParams(location.search), demo = query.get('demo') === '1', stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.26;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; stage.append(renderer.domElement);

const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(SEA.teal, 0.0135);
const game = new LamplighterGame(), controls = createControls(renderer.domElement);
const sun = createSunLight({ color: '#8fe9ff', intensity: 1.15, radius: 27, mapSize: 2048, near: 1, far: 130 }), sunFrom = SUN.clone().multiplyScalar(60);
scene.add(sun, sun.target, createFillLight({ skyColor: '#3f9fd0', groundColor: '#0b2a4c', intensity: 0.6 }));
const sky = createSky(scene, renderer), islands = createIslands(scene), props = createProps(scene), lighthouse = createLighthouse(scene, props.solid);
const lamps = createLamps(scene, game), character = createCharacter(scene, game), shades = createShades(scene, game), effects = createEffects(scene, game, lamps, character), life = createLife(scene, game);
const view = createCamera(game, controls), camera = view.camera, post = createPost(renderer, scene, camera, game), audio = createAudio(game);
const hud = createHud(document.getElementById('hud'), game, { visible: query.get('hud') !== '0', demo });

const resize = () => { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 1.75, Math.sqrt(4.2e6 / (w * h))); renderer.setPixelRatio(dpr); renderer.setSize(w, h); view.resize(w / h); post.resize(w, h, dpr); effects.resize(h * dpr); sky.resize(h * dpr); life.resize(h * dpr); };
addEventListener('resize', resize); resize();

const face = () => controls.router.setLook(game.player.yaw, 0);
let bot = null;
const attachBot = () => { bot = demo ? new Autopilot(game, domHands(renderer.domElement), SENSITIVITY) : null; };
for (const e of ['started', 'restarted', 'respawn']) game.on(e, face);
game.on('restarted', attachBot);
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Enter' && game.phase === 'title') { game.command('start'); controls.frame(); }
  else if (e.code === 'KeyR' && (game.phase === 'won' || game.paused)) game.command('restart');
  else if (e.code === 'Escape' || e.code === 'KeyP') game.command('pause');
});
renderer.domElement.style.cursor = 'grab';
if (demo) { game.command('start'); attachBot(); }

/** With no drag for a moment, the view eases round behind a sideways runner. Part of the rules of motion, so it runs in fixed steps. */
let lastYaw = 0, idle = 0;
function assist(input) {
  const r = controls.router; idle = Math.abs(r.yaw - lastYaw) > 1e-9 ? 0 : idle + STEP;
  if (idle > 0.9 && game.player.speed > 2 && input.moveX && input.moveY >= 0) { const d = Math.atan2(Math.sin(game.player.yaw - r.yaw), Math.cos(game.player.yaw - r.yaw)); r.setLook(r.yaw + d * 0.9 * STEP, r.pitch * (1 - 0.5 * STEP)); }
  lastYaw = r.yaw;
}

// requestAnimationFrame's own time is the only clock. The rules advance in 1/120 s steps, so a visit replays exactly.
let last = null, owed = 0, time = 0, frames = 0; const prev = new THREE.Vector3(), pos = new THREE.Vector3(), snap = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = last === null ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  if (!game.paused) owed += dt; else dt = 0;
  const p = game.player;
  while (owed >= STEP - 1e-7) { owed -= STEP; prev.set(p.x, p.y, p.z); bot?.step(STEP, controls.router.yaw); const input = controls.frame(); game.step(input); if (game.phase === 'playing') assist(input); }
  const q = game.player; pos.set(q.x, q.y, q.z); if (prev.distanceToSquared(pos) < 1) pos.lerpVectors(prev, pos, THREE.MathUtils.clamp(owed / STEP, 0, 1));
  time += dt; shared.uTime.value = time; shared.uPlayer.value.copy(pos); shared.uClear.value = game.phase === 'playing' && game.mode !== 'finale' ? 1 : 0; frames++;
  lamps.update(dt, time, camera); props.update(dt, lamps.powerOf); lighthouse.update(dt, game); character.update(dt, pos, time, camera); shades.update(dt, pos, time, camera);
  if (!game.paused) view.update(dt, pos);
  sky.update(dt, camera, THREE.MathUtils.smoothstep(lighthouse.burn, 0, 1)); islands.update(time, camera); life.update(dt); effects.update(dt, camera, pos, time);
  // Shadow frustum follows the player in whole texels, so edges don't crawl.
  const focus = game.mode === 'finale' || game.phase === 'won' ? lighthouse.group.position : pos, texel = 54 / 2048; snap.set(Math.round(focus.x / texel) * texel, Math.round(focus.y / texel) * texel, Math.round(focus.z / texel) * texel); sun.target.position.copy(snap); sun.position.copy(snap).add(sunFrom);
  audio.update(); hud.update(dt); post.update(dt, pos, time);
}
globalThis.__A3GAME_GAME__ = { getState: () => ({ ...game.getState(), frames, autopilot: bot ? `${bot.i}/${bot.plan.length}` : null }), game, scene, renderer };
requestAnimationFrame(frame);
