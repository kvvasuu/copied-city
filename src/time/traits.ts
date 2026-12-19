import { trait } from "koota";

/** The clock of the game, in seconds. It stops with the pause. */
export const Time = trait({ delta: 0, elapsed: 0 });
