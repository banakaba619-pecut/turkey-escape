// Keyboard + mouse + touch input, normalised to game actions.
// One job: turn raw events into `pressed` edges and `held` states.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;

  const KEYMAP = {
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    ArrowDown: 'slide',
    KeyS: 'slide',
    ArrowLeft: 'slow',
    KeyA: 'slow',
    ArrowRight: 'fast',
    KeyD: 'fast',
    KeyP: 'pause',
    Escape: 'pause',
    KeyM: 'mute',
    Enter: 'confirm',
    KeyR: 'restart',
    KeyH: 'hide',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(action);
    held.add(action);
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) held.delete(action);
  }
  function onMouseMove(e) {
    const r = canvas.getBoundingClientRect();
    mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  }
  function onMouseDown(e) {
    onMouseMove(e);
    mouseDown = true;
    pressed.add('jump');
    held.add('jump');
  }
  function onMouseUp() {
    mouseDown = false;
    held.delete('jump');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    mouseX = (t.clientX - r.left) * (canvas.width / r.width);
    mouseY = (t.clientY - r.top) * (canvas.height / r.height);
    pressed.add('jump');
    held.add('jump');
  }, { passive: false });
  canvas.addEventListener('touchend', () => held.delete('jump'), { passive: true });

  return {
    isHeld(action) {
      return held.has(action);
    },
    wasPressed(action) {
      return pressed.has(action);
    },
    consume(action) {
      pressed.delete(action);
    },
    // Call at the end of each frame: edges live for one frame only.
    endFrame() {
      pressed.clear();
    },
    mouse() {
      return { x: mouseX, y: mouseY, down: mouseDown };
    },
  };
}
