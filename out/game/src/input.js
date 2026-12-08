// Keyboard and pointer input, mapped to held states plus edge actions.
// The world reads a plain object each step; this module owns the DOM.

export function createInput(canvas) {
  const held = new Set();
  const edges = new Set();
  let pointerLeft = false;
  let pointerRight = false;
  let pointerPlunger = false;

  const KEYMAP = {
    KeyZ: 'left', KeyA: 'left', ArrowLeft: 'left',
    Slash: 'right', KeyX: 'right', ArrowRight: 'right',
    Space: 'plunger', ArrowDown: 'plunger',
    KeyQ: 'nudgeLeft', KeyE: 'nudgeRight',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute', Enter: 'start',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!held.has(action)) edges.add(action);
    held.add(action);
  }

  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    held.delete(action);
    if (action === 'plunger') edges.add('plungerRelease');
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 720;
    const y = ((e.clientY - rect.top) / rect.height) * 1200;
    // Bottom-right corner is the plunger lane: hold it to charge.
    if (x > 620 && y > 950) {
      pointerPlunger = true;
      edges.add('plunger');
      return;
    }
    if (x < 360) {
      pointerLeft = true;
      edges.add('left');
    } else {
      pointerRight = true;
      edges.add('right');
    }
  }

  function onPointerUp(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 720;
    if (pointerPlunger) {
      pointerPlunger = false;
      edges.add('plungerRelease');
    }
    if (x < 360) pointerLeft = false;
    else pointerRight = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  // Read the held states and consume this frame's edge actions.
  function poll() {
    const input = {
      left: held.has('left') || pointerLeft,
      right: held.has('right') || pointerRight,
      plungerHeld: held.has('plunger') || pointerPlunger,
      plungerRelease: edges.has('plungerRelease'),
      nudgeLeft: edges.has('nudgeLeft'),
      nudgeRight: edges.has('nudgeRight'),
      start: edges.has('start'),
      pause: edges.has('pause'),
      mute: edges.has('mute'),
      clicked: edges.has('left') || edges.has('right') || edges.has('plunger'),
    };
    edges.clear();
    return input;
  }

  return { poll };
}
