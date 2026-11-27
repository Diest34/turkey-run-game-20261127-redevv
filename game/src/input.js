// Keyboard and pointer input. Held keys give a slide state; one-shot presses (jump, start or
// restart, pause, mute) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let sliding = false;
  let actions = 0;

  function pressJump() {
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  }

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) pressJump();
    } else if (SLIDE.has(event.code)) {
      sliding = true;
      if (!event.repeat) actions |= ACTION_SLIDE;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SLIDE.has(event.code)) sliding = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    sliding = false;
  });
  target.addEventListener('pointerdown', (event) => {
    // Left click (or tap) jumps; right click slides. The context menu never appears.
    if (event.button === 2) {
      sliding = true;
      actions |= ACTION_SLIDE;
    } else {
      pressJump();
    }
    event.preventDefault();
  });
  target.addEventListener('pointerup', (event) => {
    if (event.button === 2) sliding = false;
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** True while a slide key (or the right mouse button) is held down. */
    isSliding() {
      return sliding;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
