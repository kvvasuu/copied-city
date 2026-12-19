/** The UI also moves while the game is paused, so it has its own clock. In seconds. */
export const uiClock = { delta: 0 };

/** How long a change on the UI takes to settle, in milliseconds. */
const SETTLE_TIME = 700;

let lastFrame = 0;
let awakeUntil = 0;

export function updateUiClock() {
  const now = performance.now();
  // The first frame after a break goes on from where the last one stopped
  uiClock.delta = Math.min((now - lastFrame) / 1000, 1 / 30);
  lastFrame = now;
}

/** Call it when something on the UI changes: a paused game draws frames only until that settles. */
export function wakeUi() {
  awakeUntil = performance.now() + SETTLE_TIME;
}

export const isUiAwake = () => performance.now() < awakeUntil;
