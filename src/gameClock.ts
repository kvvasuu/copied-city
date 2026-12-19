import { uniform } from "three/tsl";

/** Seconds the game has run, without pauses. Shaders use it in place of TSL's `time`, which doesn't stop. */
export const gameTime = uniform(0);

const timers = new Set<{ end: number; callback: () => void }>();

/** `setTimeout` in seconds of the game. Returns a function that cancels it. */
export function afterSeconds(seconds: number, callback: () => void) {
  const timer = { end: gameTime.value + seconds, callback };
  timers.add(timer);
  return () => void timers.delete(timer);
}

export function updateClock(time: number) {
  gameTime.value = time;
  for (const timer of timers) {
    if (timer.end > time) continue;
    timers.delete(timer);
    timer.callback();
  }
}
