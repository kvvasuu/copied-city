import { createActions } from "koota";
import { SlowMotion, Time } from "./traits";

export const timeActions = createActions((world) => ({
  /** Slows the time down at once, for `duration` seconds of the game. It gets back to its usual speed by then. */
  slowDown: (duration: number) => {
    const { elapsed } = world.get(Time)!;
    world.add(SlowMotion({ start: elapsed, end: elapsed + duration }));
  },

  reset: () => world.remove(SlowMotion),
}));
