import { defaultKeys } from './preferences.js';

// A browser can omit the click when a player taps a menu with a second
// finger while their first is still on the joystick.
function bindSecondaryTaps(root) {
  const taps = new Map();
  root.addEventListener('touchstart', event => {
    if (event.touches.length < 2) return;
    for (const touch of event.changedTouches) {
      const button = touch.target.closest?.('button');
      if (!button || button.disabled || button.matches('.act-btn, #btnInteract, #btn-pause, #resumeIcon')) continue;
      taps.set(touch.identifier, {button, x: touch.clientX, y: touch.clientY});
    }
  }, {passive: true});

  root.addEventListener('touchmove', event => {
    for (const touch of event.changedTouches) {
      const tap = taps.get(touch.identifier);
      if (tap && Math.hypot(touch.clientX - tap.x, touch.clientY - tap.y) > 10) taps.delete(touch.identifier);
    }
  }, {passive: true});

  root.addEventListener('touchcancel', event => {
    for (const touch of event.changedTouches) taps.delete(touch.identifier);
  });
  root.addEventListener('touchend', event => {
    for (const touch of event.changedTouches) {
      const tap = taps.get(touch.identifier);
      taps.delete(touch.identifier);
      if (!tap || tap.button.disabled) continue;
      if (!tap.button.contains(document.elementFromPoint(touch.clientX, touch.clientY))) continue;
      event.preventDefault(); // Suppress a compatibility click on browsers that send one.
      tap.button.click();
    }
  }, {passive: false});
}

// Pointer capture keeps the joystick and attack hold independent during multitouch.
export function bindInputs({ playing, attack, dash, interact, swap, enableSound, bindings = () => defaultKeys, paused = () => false, togglePause = () => {}, resume = () => {}, confirming = () => false, cancelConfirmation = () => {} }) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { reset() {}, consumeDash() {}, attacking: () => false, movement: () => ({ x: 0, y: 0 }) };
  }
  bindSecondaryTaps(document.getElementById('game-root'));
  const keys = new Set();
  const zone = document.getElementById('joystickZone');
  const knob = document.getElementById('joystickKnob');
  const attackButton = document.getElementById('btnAttack');
  const stick = { id: null, x: 0, y: 0 };
  let attackPointer = null;
  let dashQueued = false;
  const actionPointers = new Map();
  const queueDash = () => { dashQueued = true; };

  const actions = { attack, dash: queueDash, interact, swap };
  const held = action => bindings()[action].some(code => keys.has(code));

  window.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const { code } = event;
    const action = Object.keys(defaultKeys).find(id => bindings()[id].includes(code));
    const pauseKey = action === 'pause' || code === 'Escape';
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
    if (!action) return;
    if (typeof HTMLButtonElement !== 'undefined' && event.target instanceof HTMLButtonElement && (code === 'Space' || code === 'Enter')) return;
    event.preventDefault();
    if (keys.has(code) || event.repeat) return;
    keys.add(code);
    if (actions[action]) {
      enableSound();
      actions[action]();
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
    event.stopPropagation();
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
    event.stopPropagation();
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
  // Every action owns its own finger. Never gate on isPrimary: the stick
  // normally owns that pointer while another finger presses an action button.
  for (const [id, action] of [['btnDash', queueDash], ['btnSwap', swap], ['btnInteract', interact]]) {
    const button = document.getElementById(id);
    button.addEventListener('pointerdown', event => {
      if (!playing() || actionPointers.has(id) || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      enableSound();
      actionPointers.set(id, event.pointerId);
      button.setPointerCapture(event.pointerId);
      button.classList.add('pressed');
      action();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => {
        if (actionPointers.get(id) !== event.pointerId) return;
        actionPointers.delete(id);
        button.classList.remove('pressed');
        if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
        // Releasing this finger must not clear either the queued dash or stick.
      });
    }
    button.addEventListener('click', event => {
      // Keyboard/assistive activation only; ignore synthesized touch/mouse clicks.
      if (playing() && event.detail === 0) { enableSound(); action(); }
    });
  }

  function reset() {
    keys.clear();
    dashQueued = false;
    for (const [id, pointerId] of actionPointers) {
      const button = document.getElementById(id);
      button.classList.remove('pressed');
      actionPointers.delete(id);
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    }
    releaseStick();
    releaseAttack();
  }
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset();
  });

  return {
    reset,
    consumeDash() {
      if (!dashQueued) return;
      dashQueued = false;
      if (playing()) dash(); // The game callback reads the live joystick vector.
    },
    attacking() {
      return attackPointer !== null || held('attack');
    },
    movement() {
      let x = stick.x, y = stick.y;
      if (held('left')) x--;
      if (held('right')) x++;
      if (held('up')) y--;
      if (held('down')) y++;
      const length = Math.hypot(x, y);
      if (length > 1) return { x: x / length, y: y / length };
      return { x, y };
    }
  };
}
