import { createRef } from "react";
import type { Group, Vector3Like } from "three";

/** Puffs that can be in the air at once. */
export const PUFFS = 8;
export const puffs = createRef<Group>();
let next = 0;

/** A ring of dust at `position` that spreads to the sides and a bit `towards` another point. */
export function kickUpDust(position: Vector3Like, towards: Vector3Like, size: number) {
  const puff = puffs.current?.children[next++ % PUFFS];
  if (!puff) return;
  puff.position.copy(position);
  puff.lookAt(towards.x, towards.y, towards.z);
  // So that no two look the same
  puff.rotateZ(Math.random() * 2 * Math.PI);
  puff.scale.setScalar(size);
  puff.userData.age = 0;
  puff.visible = true;
}
