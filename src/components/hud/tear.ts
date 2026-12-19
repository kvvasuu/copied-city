import { floor, hash, step } from "three/tsl";
import type { Node } from "three/webgpu";
import { gameTime } from "../../gameClock";

/** How often a torn picture changes, in times per second. */
const RATE = 12;

/** A whole number, another one each time. */
export const moment = floor(gameTime.mul(RATE));

const random = (seed: Node<"float">, offset: number) => hash(seed.add(moment.mul(57)).add(offset));

/** How far a row jumps to the side, up to half of `amount`. At most this `part` of the rows does, and now and then none. */
export function tearRows(row: Node<"float">, amount: Node<"float">, part: number) {
  const moves = step(amount.oneMinus().mul(0.6), hash(moment.add(7)));
  const torn = step(amount.mul(part).oneMinus(), random(row, 0)).mul(moves);
  return random(row, 1000).sub(0.5).mul(torn).mul(amount);
}
