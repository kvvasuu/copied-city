import { trait } from "koota";
import { Vector3 } from "three";

export const Position = trait(() => new Vector3());

/** In meters per second. */
export const Velocity = trait(() => new Vector3());

export const Interactable = trait({ radius: 2 });
export const IsFocused = trait();

/** Something the camera can lock on, standing on its `Position`. From a function, so that `get` doesn't make a copy. */
export const Lockable = trait(() => ({ height: 1 }));
export const IsLockCandidate = trait();
export const IsLocked = trait();

/** The camera goes up to it for a moment after an interaction, to a point this far above its `Position`. */
export const CameraShot = trait({ height: 0 });
