import type { Obstacles } from "@pmndrs/klipp";
import { createQuery, system, type Entity, type World } from "koota";
import { degreesToRadians, vec2, vec3 } from "math";
import { Vector3, type Camera } from "three";
import { IS_TOUCH } from "../device";
import { moveTag } from "../ecs/moveTag";
import { Position } from "../ecs/traits";
import { characterStatus } from "../player/characterStatus";
import { useCameraStore } from "../stores/cameraStore";
import { useStatusStore } from "../stores/statusStore";
import { targetingActions } from "./actions";
import { IsLockCandidate, IsLocked, Lockable } from "./traits";

/** Distances from the player, in meters. The lock lets go right next to the target, where its direction jumps around. */
const MIN_DISTANCE = 0.8;
const LOCK_DISTANCE = 25;
const RELEASE_DISTANCE = 30;
/** How far from the middle of the screen a target can be. */
const MIN_ALIGNMENT = Math.cos(degreesToRadians(40));
/** With fingers the pod shoots at it on its own. So it stays with one until another is this much closer to there. */
const STICKINESS = IS_TOUCH ? 0.03 : 0;

const lockables = createQuery(Lockable, Position);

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

/** With fingers a target can't be past the sides of the screen either, which are close on an upright phone. */
const getMinAlignment = ({ projectionMatrix }: Camera) =>
  IS_TOUCH ? Math.max(MIN_ALIGNMENT, 1 / Math.hypot(1, 1 / projectionMatrix.elements[0])) : MIN_ALIGNMENT;

/** The target in reach and in sight that is the nearest to the middle of the screen. */
function findCandidate(world: World, camera: Camera, obstacles: Obstacles | null) {
  let best: Entity | undefined;
  let bestAlignment = getMinAlignment(camera);

  camera.position.toArray(from);
  camera.getWorldDirection(direction).toArray(ahead);
  for (const entity of world.query(lockables)) {
    if (!isWithin(entity, LOCK_DISTANCE)) continue;

    const { x, y, z } = entity.get(Position)!;
    vec3.subtract(way, vec3.set(to, x, y + entity.get(Lockable)!.height / 2, z), from);
    const stickiness = entity.has(IsLockCandidate) ? STICKINESS : 0;
    const alignment = vec3.dot(way, ahead) / vec3.length(way) + stickiness;
    if (alignment <= bestAlignment || (obstacles && obstacles.cast(from, to, 0) < 1)) continue;

    best = entity;
    bestAlignment = alignment;
  }
  return best;
}

/** Lets go of the locked target once it's out of reach, otherwise returns it. */
export const updateLocked = system((world) => {
  const locked = world.queryFirst(IsLocked);
  if (!locked || isWithin(locked, RELEASE_DISTANCE)) return locked;
  targetingActions(world).release();
});

/** Moves `IsLockCandidate` to the target `Q` would lock on. */
export const updateCandidate = system((world, camera: Camera, obstacles: Obstacles | null) => {
  const { cinematicMode, view } = useCameraStore.getState();
  const canLock =
    !world.queryFirst(IsLocked) && view === "follow" && !cinematicMode && useStatusStore.getState().controlsEnabled;
  moveTag(world, IsLockCandidate, canLock ? findCandidate(world, camera, obstacles) : undefined);
});
