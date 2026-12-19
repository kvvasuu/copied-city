import { degreesToRadians } from "math";
import { Object3D, Quaternion, Vector3, type Vector3Like } from "three";

export const PLAYER_START_POS = new Vector3(42.5, 1.14, -6);
export const PLAYER_START_ROTATION_Y = degreesToRadians(-45);

export const characterStatus = {
  position: PLAYER_START_POS.clone(),
  /** Where the player is drawn in this frame, between its last two physics steps. */
  renderPosition: PLAYER_START_POS.clone(),
  quaternion: new Quaternion().setFromAxisAngle(Object3D.DEFAULT_UP, PLAYER_START_ROTATION_Y),
  linvel: new Vector3(),
  /** Velocity that a blast gives the player in the next physics step, zero without one. */
  blast: new Vector3(),
  inputDir: new Vector3(),
  /** Whether the player faces where it aims and not where it goes. */
  aiming: false,
  /** Whether the last physics step started a jump. */
  jumped: false,
  /** Whether the last physics step started a dash. */
  dashed: false,
  /** Whether the player is in the middle of a dash. */
  dashing: false,
};

/** From the middle of the player to a point this far above `position`, in meters. */
export function distanceToPlayer({ x, y, z }: Vector3Like, height: number) {
  const { position } = characterStatus;
  return Math.hypot(position.x - x, position.y - y - height, position.z - z);
}

/** Puts the player back at the start, standing still. */
export function resetCharacter() {
  characterStatus.position.copy(PLAYER_START_POS);
  characterStatus.renderPosition.copy(PLAYER_START_POS);
  characterStatus.quaternion.setFromAxisAngle(Object3D.DEFAULT_UP, PLAYER_START_ROTATION_Y);
  characterStatus.linvel.set(0, 0, 0);
  characterStatus.blast.set(0, 0, 0);
  characterStatus.dashing = false;
}
