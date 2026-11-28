// input.js — mouse and keyboard, both gentle.
// One clear job: translate pointer drags and key presses into the puzzle's
// own verbs (turn, settle, begin again) and hand them to the game loop.
// Dragging turns the ring nearest the pointer; arrow keys turn the selected
// ring; 1/2/3 pick a ring; space settles it when it is aligned.

export function makeInput(canvas, hooks) {
  const state = {
    dragging: false,
    lastAngle: 0,
    pointerRing: null,
  };

  function pointerAngle(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - (rect.height / 2 + 18);
    return Math.atan2(y, x);
  }

  function pointerRadius(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - (rect.height / 2 + 18);
    return Math.hypot(x, y);
  }

  canvas.addEventListener('pointerdown', (e) => {
    hooks.onGesture();
    if (hooks.mode() === 'close') { hooks.onBeginAgain(); return; }
    const r = pointerRadius(e);
    const ring = hooks.nearestRing(r);
    if (ring !== null) {
      state.dragging = true;
      state.pointerRing = ring;
      state.lastAngle = pointerAngle(e);
      canvas.classList.add('dragging');
      hooks.onSelectRing(ring);
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const a = pointerAngle(e);
    let d = a - state.lastAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    state.lastAngle = a;
    hooks.onDragTurn(d);
  });

  function endDrag(e) {
    if (!state.dragging) return;
    state.dragging = false;
    state.pointerRing = null;
    canvas.classList.remove('dragging');
    if (e && e.pointerId !== undefined && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (e) => {
    if (e.repeat && e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
    hooks.onGesture();
    if (hooks.mode() === 'close') { hooks.onBeginAgain(); return; }
    if (e.code === 'ArrowLeft') { hooks.onKeyTurn(-1); e.preventDefault(); }
    else if (e.code === 'ArrowRight') { hooks.onKeyTurn(1); e.preventDefault(); }
    else if (e.code === 'Space') { hooks.onSettle(); e.preventDefault(); }
    else if (e.code === 'Digit1') hooks.onSelectRing(0);
    else if (e.code === 'Digit2') hooks.onSelectRing(1);
    else if (e.code === 'Digit3') hooks.onSelectRing(2);
    else if (e.code === 'Tab') { hooks.onNextRing(); e.preventDefault(); }
  });

  return state;
}
