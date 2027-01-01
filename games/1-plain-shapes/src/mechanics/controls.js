// Browser input for the mechanic: the vendored A3 router turns DOM events into frames; the demo sends it the same events.
import { A3GameInputRouter, A3GameLookMode } from '../vendor/a3game/engine/input-router.js';
export const SENSITIVITY = 0.0032;

export function createControls(target) {
  const router = new A3GameInputRouter({ target, lookMode: A3GameLookMode.DRAG, pointerSensitivity: SENSITIVITY, maxPitch: 0.62, gamepadIndex: 0,
    actionBindings: { KeyE: 'interact', KeyF: 'interact', Enter: 'interact' } }).enable();
  let interact = false;
  router.onAction((action, phase) => { if (action === 'interact' && phase === 'pressed') interact = true; });
  return {
    router,
    frame() {
      const s = router.sample(), f = { moveX: s.moveX, moveY: s.moveY, yaw: s.yaw, pitch: s.pitch, jump: s.jump, hold: router.isActionHeld('jump'), interact };
      interact = false;
      return f;
    },
  };
}
/** Hands for the autopilot: dispatches the DOM events a keyboard and mouse would. */
export function domHands(target) {
  const key = (type, code) => { const e = new KeyboardEvent(type, { code, bubbles: true, cancelable: true }); e.demo = true; window.dispatchEvent(e); };
  let dragging = false;
  return {
    down: (code) => key('keydown', code),
    up: (code) => key('keyup', code),
    look(dx) {
      const send = (type, o) => { const e = new PointerEvent(type, { bubbles: true, button: 2, buttons: 2, ...o }); e.demo = true; target.dispatchEvent(e); };
      if (!dragging) { dragging = true; }
      send('pointerdown', {}); send('pointermove', { movementX: dx, movementY: 0 }); send('pointerup', { buttons: 0 });
    },
  };
}
