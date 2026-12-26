// Pointer IDs keep movement, looking and action buttons independent for multitouch.
export function joystickAxes(dx, dy, radius) {
  const distance = Math.hypot(dx, dy);
  if (distance < radius * 0.1) return { x: 0, y: 0 };
  const scale = Math.max(radius, distance);
  return { x: dx / scale, y: -dy / scale };
}

export function createTouchControls({ root, lookArea, enabled, onMove, onLook, onAction, viewportHeight = () => window.innerHeight }) {
  const stick = root.querySelector('[data-stick]');
  const thumb = root.querySelector('[data-thumb]');
  let moveId = null, lookId = null, originX = 0, originY = 0, lastX = 0, lastY = 0, radius = 1;
  function releaseMove() {
    moveId = null;
    onMove(0, 0);
    thumb.style.transform = 'translate(0px, 0px)';
  }
  function reset() { releaseMove(); lookId = null; }
  stick.addEventListener('pointerdown', (event) => {
    if (!enabled() || moveId !== null) return;
    event.preventDefault();
    const rect = stick.getBoundingClientRect();
    originX = rect.left + rect.width / 2; originY = rect.top + rect.height / 2;
    radius = rect.width * 0.35;
    moveId = event.pointerId;
    stick.setPointerCapture(moveId);
    move(event);
  });
  function move(event) {
    if (event.pointerId !== moveId || !enabled()) return;
    event.preventDefault();
    const axes = joystickAxes(event.clientX - originX, event.clientY - originY, radius);
    onMove(axes.x, axes.y);
    thumb.style.transform = `translate(${axes.x * radius}px, ${-axes.y * radius}px)`;
  }
  stick.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(type, (event) => { if (event.pointerId === moveId) releaseMove(); });
  }
  lookArea.addEventListener('pointerdown', (event) => {
    if (!enabled() || lookId !== null) return;
    event.preventDefault();
    lookId = event.pointerId; lastX = event.clientX; lastY = event.clientY;
    lookArea.setPointerCapture(lookId);
  });
  lookArea.addEventListener('pointermove', (event) => {
    if (event.pointerId !== lookId || !enabled()) return;
    event.preventDefault();
    const sensitivity = Math.PI / Math.max(320, viewportHeight());
    onLook((event.clientX - lastX) * sensitivity, (event.clientY - lastY) * sensitivity);
    lastX = event.clientX; lastY = event.clientY;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    lookArea.addEventListener(type, (event) => { if (event.pointerId === lookId) lookId = null; });
  }
  for (const button of root.querySelectorAll('[data-action]')) {
    button.addEventListener('pointerdown', (event) => {
      if (!enabled()) return;
      event.preventDefault();
      onAction(button.dataset.action);
    });
  }
  return { reset };
}
