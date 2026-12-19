import { trait } from "koota";
import { Vector3 } from "three";

export const Position = trait(() => new Vector3());

/** In meters per second. */
export const Velocity = trait(() => new Vector3());
