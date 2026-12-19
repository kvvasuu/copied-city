import { trait } from "koota";

export const IsPickable = trait();

/** Not there for the player yet. */
export const IsHidden = trait();

/** A small item that the player collects on the way, without `E`. */
export const IsDrop = trait();

/** When a drop that nobody has picked up is gone, in seconds of the game. */
export const Expires = trait(() => ({ at: 0 }));

/** When a picked up item starts to disappear and when it's gone, in seconds of the game. */
export const PickedUp = trait({ start: 0, end: 0 });
