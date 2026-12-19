import { trait } from "koota";

/** What the player defends. There is always one. */
export const IsTower = trait();

/** The light around the tower, and since when it's on, in seconds of the game. */
export const Hologram = trait({ shownAt: 0 });
