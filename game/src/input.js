// Keyboard and mouse input: one frame's worth of keys and the course marker the player
// sets with a click. No game rule lives here — input.js only reports what the player did.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';
export const ACTION_SURVEY = 'survey';

/** Keys that steer or act, so the page never scrolls while the game is played. */
const HANDLED = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
  'w', 'a', 's', 'd', 'W', 'A', 'S', 'D',
  'e', 'E', 'p', 'P', 'm', 'M', 'r', 'R', 'Enter', 'Escape',
]);

/**
 * Watches the canvas and the window. `read()` returns this frame's input:
 * thrust/steer/brake for flying, a one-shot action when a key was just pressed,
 * and the world position of the course marker (or null when there is none).
 */
export function createInput(canvas, toWorld) {
  const held = new Set();
  const pressed = new Set();
  let marker = null;

  function onKeyDown(event) {
    if (HANDLED.has(event.key)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    pressed.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }

  function onKeyUp(event) {
    held.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    marker = toWorld(x, y);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  function take(action) {
    if (!pressed.has(action)) return false;
    pressed.delete(action);
    return true;
  }

  function read() {
    const input = {
      thrust: held.has('w') || held.has('ArrowUp'),
      reverse: held.has('s') || held.has('ArrowDown'),
      steer: (held.has('a') || held.has('ArrowLeft') ? -1 : 0) + (held.has('d') || held.has('ArrowRight') ? 1 : 0),
      brake: held.has(' '),
      survey: held.has('e'),
      confirm: take('Enter'),
      pause: take('p') || take('Escape'),
      restart: take('r'),
      mute: take('m'),
      marker,
    };
    pressed.clear();
    return input;
  }

  function clearMarker() {
    marker = null;
  }

  return { read, clearMarker };
}
