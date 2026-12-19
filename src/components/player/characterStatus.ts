import { degreesToRadians } from "math";
import { Object3D, Quaternion, Vector3, type Vector3Like } from "three";
import { useStatusStore } from "../../stores/statusStore";

/** Where the player starts, and where it faces. */
export const STARTS = {
  road: { position: new Vector3(42.5, 1.14, -6), rotationY: degreesToRadians(-45) },
  tower: { position: new Vector3(-21, 1.14, -4), rotationY: degreesToRadians(-90) },
};

export const characterStatus = {
  position: STARTS.road.position.clone(),
  /** Where the player is drawn in this frame, between its last two physics steps. */
  renderPosition: STARTS.road.position.clone(),
  quaternion: new Quaternion().setFromAxisAngle(Object3D.DEFAULT_UP, STARTS.road.rotationY),
  linvel: new Vector3(),
  /** Velocity that a blast gives the player in the next physics step, zero without one. */
  blast: new Vector3(),
  /** The same as the player bounces off something. The controls still work then. */
  recoil: new Vector3(),
  inputDir: new Vector3(),
  /** Whether the player faces where it aims and not where it goes. */
  aiming: false,
  /** Whether the last physics step started a jump. */
  jumped: false,
  /** Whether the last physics step started a dash. */
  dashed: false,
  /** Whether the player is in the middle of a dash. */
  dashing: false,
  /** Whether the next dash doesn't have to wait for the recharge. */
  dashReset: false,
};

/** From the middle of the player to a point this far above `position`, in meters. */
export function distanceToPlayer({ x, y, z }: Vector3Like, height: number) {
  const { position } = characterStatus;
  return Math.hypot(position.x - x, position.y - y - height, position.z - z);
}

/** Puts the player where the run starts, standing still. */
export function resetCharacter() {
  const { position, rotationY } = STARTS[useStatusStore.getState().start];
  characterStatus.position.copy(position);
  characterStatus.renderPosition.copy(position);
  characterStatus.quaternion.setFromAxisAngle(Object3D.DEFAULT_UP, rotationY);
  characterStatus.linvel.set(0, 0, 0);
  characterStatus.blast.set(0, 0, 0);
  characterStatus.recoil.set(0, 0, 0);
  characterStatus.dashing = false;
  characterStatus.dashReset = false;
}
