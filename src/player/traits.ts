import { trait } from "koota";

/** Of the world. The blasts that took energy from the pod since it was last full. */
export const Energy = trait(() => ({
  hits: 0,
  /** When the last one was, in seconds of the game. */
  hitAt: -1e6,
}));
