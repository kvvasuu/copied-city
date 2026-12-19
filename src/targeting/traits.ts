import { trait } from "koota";

/** Something the camera can lock on, standing on its `Position`. From a function, so that `get` doesn't make a copy. */
export const Lockable = trait(() => ({ height: 1 }));
export const IsLockCandidate = trait();
export const IsLocked = trait();
