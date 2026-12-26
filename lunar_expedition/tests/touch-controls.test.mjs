import test from 'node:test';
import assert from 'node:assert/strict';
import { createTouchControls, joystickAxes } from '../touch-controls.js';

class Surface extends EventTarget {
  style = {};
  dataset = {};
  captures = [];
  setPointerCapture(id) { this.captures.push(id); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
}
function pointer(target, type, id, x = 50, y = 50) {
  const event = new Event(type, { cancelable: true });
  Object.assign(event, { pointerId: id, clientX: x, clientY: y });
  target.dispatchEvent(event);
}
function fixture() {
  const stick = new Surface(), thumb = new Surface(), look = new Surface(), button = new Surface();
  button.dataset.action = 'interact';
  const moves = [], looks = [], actions = [];
  let active = true;
  const root = { querySelector: (selector) => selector === '[data-stick]' ? stick : thumb, querySelectorAll: () => [button] };
  const controls = createTouchControls({ root, lookArea: look, enabled: () => active,
    onMove: (...axes) => moves.push(axes), onLook: (...axes) => looks.push(axes), onAction: (action) => actions.push(action), viewportHeight: () => 400 });
  return { stick, thumb, look, button, moves, looks, actions, controls, pause: () => { active = false; controls.reset(); } };
}

test('joystick preserves analog speed, caps diagonals, and has a neutral dead zone', () => {
  assert.deepEqual(joystickAxes(1, 1, 35), { x: 0, y: 0 });
  assert.equal(joystickAxes(0, -17.5, 35).y, 0.5);
  const diagonal = joystickAxes(100, -100, 35);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-10);
  assert.ok(diagonal.x > 0 && diagonal.y > 0);
});

test('movement, camera and actions accept simultaneous independent fingers', () => {
  const f = fixture();
  pointer(f.stick, 'pointerdown', 1, 50, 15);
  pointer(f.look, 'pointerdown', 2, 200, 200);
  pointer(f.button, 'pointerdown', 3);
  pointer(f.look, 'pointermove', 2, 230, 220);
  assert.deepEqual(f.moves.at(-1), [0, 1]);
  assert.equal(f.looks.length, 1);
  assert.deepEqual(f.actions, ['interact']);
  pointer(f.stick, 'pointerup', 1);
  pointer(f.look, 'pointermove', 2, 240, 220);
  assert.deepEqual(f.moves.at(-1), [0, 0]);
  assert.equal(f.looks.length, 2);
});

test('unrelated fingers cannot steal the stick and cancellation clears movement', () => {
  const f = fixture();
  pointer(f.stick, 'pointerdown', 1, 85, 50);
  pointer(f.stick, 'pointerdown', 2, 15, 50);
  pointer(f.stick, 'pointermove', 2, 0, 50);
  assert.deepEqual(f.moves.at(-1), [1, -0]);
  pointer(f.stick, 'pointercancel', 1);
  assert.deepEqual(f.moves.at(-1), [0, 0]);
  assert.equal(f.thumb.style.transform, 'translate(0px, 0px)');
});

test('pause clears input and rejects stale gestures and actions', () => {
  const f = fixture();
  pointer(f.stick, 'pointerdown', 1, 50, 15);
  pointer(f.look, 'pointerdown', 2, 200, 200);
  f.pause();
  pointer(f.look, 'pointermove', 2, 250, 200);
  pointer(f.button, 'pointerdown', 3);
  pointer(f.stick, 'pointermove', 1, 50, 0);
  assert.deepEqual(f.moves.at(-1), [0, 0]);
  assert.equal(f.looks.length, 0);
  assert.equal(f.actions.length, 0);
});

test('lost camera capture requires a fresh touch before looking again', () => {
  const f = fixture();
  pointer(f.look, 'pointerdown', 1);
  pointer(f.look, 'lostpointercapture', 1);
  pointer(f.look, 'pointermove', 1, 80, 80);
  assert.equal(f.looks.length, 0);
  pointer(f.look, 'pointerdown', 2);
  pointer(f.look, 'pointermove', 2, 80, 80);
  assert.equal(f.looks.length, 1);
});
