import { InstancedBufferAttribute } from "three";
import { createShots } from "../shooting/shots";

/** What the shooters fire at the tower. */
export const enemyShots = createShots(16);
/** How big each shot is, as a multiple of the smallest one. */
export const sizes = new InstancedBufferAttribute(new Float32Array(enemyShots.count), 1);
/** What each shot takes from the tower, in points of `Health`. */
export const damages = new Float32Array(enemyShots.count);
