// FARLIGHT SURVEY — keyboard and pointer input.
// Held keys for flight, edge-triggered presses for the scanner and the
// survey action, and a click target for the title and end screens.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;

  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
  };
  const up = (e) => held.delete(e.code);
  const onClick = (e) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', onClick);

  return {
    held: (code) => held.has(code),
    pressed: (code) => pressed.has(code),
    thrust: () => held.has('KeyW') || held.has('ArrowUp'),
    brake: () => held.has('KeyS') || held.has('ArrowDown'),
    left: () => held.has('KeyA') || held.has('ArrowLeft'),
    right: () => held.has('KeyD') || held.has('ArrowRight'),
    takeClick: () => {
      const c = click;
      click = null;
      return c;
    },
    endFrame: () => pressed.clear(),
    dispose: () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      canvas.removeEventListener('pointerdown', onClick);
    },
  };
}
