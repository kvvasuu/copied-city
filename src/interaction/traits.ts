import { trait } from "koota";

/** Something the player can use with `E`, from this far in meters. */
export const Interactable = trait({ radius: 2 });
export const IsFocused = trait();

/** The camera goes up to it for a moment after an interaction, to a point this far above its `Position`. */
export const CameraShot = trait({ height: 0 });
