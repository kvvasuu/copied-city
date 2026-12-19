import { Object3D, Vector3, type Box3, type Vector3Like } from "three";
import { characterStatus } from "../player/characterStatus";

const local = new Vector3();
const nearest = new Vector3();
const contact = { distance: 0, from: new Vector3() };

/**
 * How far the middle of the player is from a box on the ground at `position`, turned by its `heading`, and the place it
 * bounces away `from`. The next call changes what this one returned.
 */
export function findTouch(position: Vector3Like, heading: number, box: Box3) {
  local.subVectors(characterStatus.position, position).applyAxisAngle(Object3D.DEFAULT_UP, -heading);
  box.clampPoint(local, nearest);
  contact.distance = local.distanceTo(nearest);

  nearest.subVectors(local, nearest).setY(0);
  // In the box or over it, where the sides are closer than the ends
  if (nearest.lengthSq() === 0) nearest.x = Math.sign(local.x) || 1;
  nearest.applyAxisAngle(Object3D.DEFAULT_UP, heading);
  contact.from.subVectors(characterStatus.position, nearest);
  return contact;
}
