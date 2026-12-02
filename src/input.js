// Pointer capture keeps the joystick and attack hold independent during multitouch.
export function bindInputs({ playing, attack, dash, interact, swap, enableSound, paused = () => false, togglePause = () => {}, resume = () => {}, confirming = () => false, cancelConfirmation = () => {} }) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { reset() {}, attacking: () => false, movement: () => ({ x: 0, y: 0 }) };
  }
  const keys = new Set();
  const zone = document.getElementById('joystickZone');
  const knob = document.getElementById('joystickKnob');
  const attackButton = document.getElementById('btnAttack');
  const stick = { id: null, x: 0, y: 0 };
  let attackPointer = null;

  const actions = {
    Space: attack, KeyJ: attack,
    ShiftLeft: dash, ShiftRight: dash, KeyK: dash,
    KeyE: interact, Enter: interact, KeyQ: swap
  };
  const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);

  window.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const { code } = event;
    const pauseKey = code === 'KeyP' || code === 'Escape';
    const resumeKey = pauseKey || code === 'Enter' || code === 'Space';
    if (paused() && confirming()) {
      if (pauseKey) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) cancelConfirmation();
      }
      // Enter/Space activate the focused confirmation button through native button behavior.
      return;
    }
    if ((paused() && resumeKey) || (playing() && pauseKey)) {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (paused()) resume();
      else togglePause();
      return;
    }
    if (!playing()) return;
    if (!movementKeys.has(code) && !Object.hasOwn(actions, code)) return;
    if (typeof HTMLButtonElement !== 'undefined' && event.target instanceof HTMLButtonElement && (code === 'Space' || code === 'Enter')) return;
    event.preventDefault();
    if (keys.has(code) || event.repeat) return;
    keys.add(code);
    if (actions[code]) {
      enableSound();
      actions[code]();
    }
  });

  window.addEventListener('keyup', event => keys.delete(event.code));

  function moveStick(event) {
    const rect = zone.getBoundingClientRect();
    const radius = rect.width * 0.27;
    let dx = event.clientX - rect.left - rect.width / 2;
    let dy = event.clientY - rect.top - rect.height / 2;
    const length = Math.hypot(dx, dy);
    if (length > radius) {
      dx *= radius / length;
      dy *= radius / length;
    }
    stick.x = Math.abs(dx) < 5 ? 0 : dx / radius;
    stick.y = Math.abs(dy) < 5 ? 0 : dy / radius;
    knob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
  }

  function releaseStick() {
    const id = stick.id;
    stick.id = null;
    stick.x = 0;
    stick.y = 0;
    knob.style.transform = '';
    if (id !== null && zone.hasPointerCapture(id)) zone.releasePointerCapture(id);
  }

  zone.addEventListener('pointerdown', event => {
    if (!playing() || stick.id !== null || event.button !== 0) return;
    event.preventDefault();
    enableSound();
    stick.id = event.pointerId;
    zone.setPointerCapture(stick.id);
    moveStick(event);
  });
  zone.addEventListener('pointermove', event => {
    if (event.pointerId === stick.id) moveStick(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    zone.addEventListener(type, event => {
      if (event.pointerId === stick.id) releaseStick();
    });
  }

  attackButton.addEventListener('pointerdown', event => {
    if (!playing() || attackPointer !== null || event.button !== 0) return;
    event.preventDefault();
    enableSound();
    attackPointer = event.pointerId;
    attackButton.setPointerCapture(attackPointer);
    attackButton.classList.add('pressed');
    attack();
  });

  function releaseAttack() {
    const id = attackPointer;
    attackPointer = null;
    attackButton.classList.remove('pressed');
    if (id !== null && attackButton.hasPointerCapture(id)) attackButton.releasePointerCapture(id);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    attackButton.addEventListener(type, event => {
      if (event.pointerId === attackPointer) releaseAttack();
    });
  }
  attackButton.addEventListener('click', event => {
    if (playing() && event.detail === 0) {
      enableSound();
      attack();
    }
  });
  for (const [id, action] of [['btnDash', dash], ['btnSwap', swap], ['btnInteract', interact]]) {
    document.getElementById(id).addEventListener('click', () => {
      if (playing()) {
        enableSound();
        action();
      }
    });
  }

  function reset() {
    keys.clear();
    releaseStick();
    releaseAttack();
  }
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset();
  });

  return {
    reset,
    attacking() {
      return attackPointer !== null || keys.has('Space') || keys.has('KeyJ');
    },
    movement() {
      let x = stick.x, y = stick.y;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x--;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x++;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y--;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y++;
      const length = Math.hypot(x, y);
      if (length > 1) return { x: x / length, y: y / length };
      return { x, y };
    }
  };
}
