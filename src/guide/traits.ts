import { trait } from "koota";

/**
 * Of the world. Which of the `GOALS` the player has to get to now, and whether the training has been on since the game
 * started.
 */
export const Guide = trait(() => ({ goal: null as number | null, trained: false }));
