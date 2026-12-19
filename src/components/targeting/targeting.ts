import type { Obstacles } from "@pmndrs/klipp";
import type { Entity } from "koota";
import { degreesToRadians, vec2, vec3 } from "math";
import { Vector3, type Camera } from "three";
import { moveTag } from "../../ecs/moveTag";
import { IsLockCandidate, IsLocked, Lockable, Position } from "../../ecs/traits";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { world } from "../../world";
import { characterStatus } from "../player/characterStatus";

/** Distances from the player, in meters. The lock lets go right next to the target, where its direction jumps around. */
const MIN_DISTANCE = 0.8;
const LOCK_DISTANCE = 25;
const RELEASE_DISTANCE = 30;
/** How far from the middle of the screen a target can be. */
const MIN_ALIGNMENT = Math.cos(degreesToRadians(40));

const direction = new Vector3();
const ahead = vec3.create();
const from = vec3.create();
const to = vec3.create();
const way = vec3.create();
const offset = vec2.create();

function isWithin(entity: Entity, maxDistance: number) {
  const { x, z } = entity.get(Position)!;
  const distance = vec2.length(vec2.set(offset, x - characterStatus.position.x, z - characterStatus.position.z));
  return distance > MIN_DISTANCE && distance < maxDistance;
}

/** The target in reach and in sight that is the nearest to the middle of the screen. */
function findCandidate(camera: Camera, obstacles: Obstacles | null) {
  let best: Entity | undefined;
  let bestAlignment = MIN_ALIGNMENT;

  camera.position.toArray(from);
  camera.getWorldDirection(direction).toArray(ahead);
  for (const entity of world.query(Lockable, Position)) {
    if (!isWithin(entity, LOCK_DISTANCE)) continue;

    const { x, y, z } = entity.get(Position)!;
    vec3.subtract(way, vec3.set(to, x, y + entity.get(Lockable)!.height / 2, z), from);
    const alignment = vec3.dot(way, ahead) / vec3.length(way);
    if (alignment <= bestAlignment || (obstacles && obstacles.cast(from, to, 0) < 1)) continue;

    best = entity;
    bestAlignment = alignment;
  }
  return best;
}

/** Lets go of the locked target once it's out of reach, otherwise returns it. */
export function updateLocked() {
  const locked = world.queryFirst(IsLocked);
  if (!locked || isWithin(locked, RELEASE_DISTANCE)) return locked;
  locked.remove(IsLocked);
}

/** Moves `IsLockCandidate` to the target `Q` would lock on. */
export function updateCandidate(camera: Camera, obstacles: Obstacles | null) {
  const { cinematicMode, view } = useCameraStore.getState();
  const canLock =
    !world.queryFirst(IsLocked) && view === "follow" && !cinematicMode && useStatusStore.getState().controlsEnabled;
  moveTag(IsLockCandidate, canLock ? findCandidate(camera, obstacles) : undefined);
}

export function toggleLock() {
  const locked = world.queryFirst(IsLocked);
  const candidate = world.queryFirst(IsLockCandidate);
  if (locked) locked.remove(IsLocked);
  else if (candidate) {
    candidate.remove(IsLockCandidate);
    candidate.add(IsLocked);
    useCameraStore.setState({ zoomed: false });
  }
}
