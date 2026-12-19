import { trait } from "koota";

/** Of the world. */
export const Victory = trait(() => ({
  /**
   * `null` until the last wave is over. The camera shows the tower from `charging` on. If the player goes on it comes back
   * while `leaving`, and then the next wave can come.
   */
  stage: null as "won" | "charging" | "saved" | "leaving" | "over" | null,
  /** When the last enemy was gone, in seconds of the game. */
  at: 1e6,
  /** When the player went on, in seconds of the game. */
  leftAt: 1e6,
}));
