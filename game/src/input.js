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

  // Programmatic press/release: used by the on-screen touch buttons,
  // so touch players get every action the keyboard has — jump, slide,
  // sprint, hide, pause and mute — instead of jump only.
  function press(action) {
    pressed.add(action);
    held.add(action);
  }
  function release(action) {
    held.delete(action);
  }

  // On-screen touch controls. Shown on touch devices (or with ?touch=1):
  // a fixed bottom bar with SPRINT (hold), SLIDE, HIDE (hold) and a big
  // JUMP, plus small PAUSE / MUTE buttons at the top. They feed the same
  // `held` / `pressed` sets the keyboard uses, so no game logic changes.
  function buildTouchControls() {
    const bar = document.createElement('div');
    bar.id = 'touch-controls';
    const left = document.createElement('div');
    left.className = 'cluster';
    const right = document.createElement('div');
    right.className = 'cluster';
    const defs = [
      { id: 'btn-sprint', label: 'SPRINT', sub: 'hold →', action: 'fast', cluster: left },
      { id: 'btn-slide', label: 'SLIDE', sub: '↓', action: 'slide', cluster: left },
      { id: 'btn-hide', label: 'HIDE', sub: 'hold', action: 'hide', cluster: left },
      { id: 'btn-jump', label: 'JUMP', sub: 'tap ×2', action: 'jump', cluster: right, big: true },
    ];
    for (const d of defs) {
      const btn = document.createElement('button');
      btn.id = d.id;
      btn.type = 'button';
      btn.className = 'tbtn' + (d.big ? ' big' : '');
      btn.innerHTML = `${d.label}<small>${d.sub}</small>`;
      const down = (e) => {
        e.preventDefault();
        press(d.action);
        btn.classList.add('active');
      };
      const up = (e) => {
        e.preventDefault();
        release(d.action);
        btn.classList.remove('active');
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
      d.cluster.appendChild(btn);
    }
    const mid = document.createElement('div');
    mid.className = 'cluster';
    for (const d of [
      { id: 'btn-pause', label: '❚❚ Pause', action: 'pause' },
      { id: 'btn-mute', label: '♪ Mute', action: 'mute' },
    ]) {
      const btn = document.createElement('button');
      btn.id = d.id;
      btn.type = 'button';
      btn.className = 'tbtn small';
      btn.textContent = d.label;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        press(d.action);
        setTimeout(() => release(d.action), 50);
      });
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
      mid.appendChild(btn);
    }
    bar.appendChild(left);
    bar.appendChild(mid);
    bar.appendChild(right);
    document.body.appendChild(bar);
  }

  const touchParams = new URLSearchParams(location.search);
  const isTouch = touchParams.has('touch')
    || window.matchMedia('(pointer: coarse)').matches
    || 'ontouchstart' in window;
  if (isTouch) buildTouchControls();

  return {
    press,
    release,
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
