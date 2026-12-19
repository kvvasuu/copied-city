import { trait } from "koota";

/** The clock of the game, in seconds. It stops with the pause. */
export const Time = trait({ delta: 0, elapsed: 0 });

/** Of the world, only while the time is slow. In seconds of the game. */
export const SlowMotion = trait({ start: 0, end: 0 });
