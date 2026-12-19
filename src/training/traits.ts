import { trait } from "koota";

/** Something to practice shooting on. */
export const IsDummy = trait();

/** What starts the training. */
export const IsTerminal = trait();

/**
 * Of the world. Which of the `STAGES` the player is in, since when in seconds of the game, and whether it has done what
 * this one teaches.
 */
export const Training = trait(() => ({ stage: null as number | null, since: 0, learned: false }));
