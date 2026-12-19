import type { Obstacles } from "@pmndrs/klipp";
import { createQuery, system, type Entity, type World } from "koota";
import { vec3 } from "math";
import { moveTag } from "../ecs/moveTag";
import { Position } from "../ecs/traits";
import { characterStatus } from "../player/characterStatus";
import { useCameraStore } from "../stores/cameraStore";
import { useStatusStore } from "../stores/statusStore";
import { Interactable, IsFocused } from "./traits";

const interactables = createQuery(Interactable, Position);

const from = vec3.create();
const to = vec3.create();

function findNearest(world: World, obstacles: Obstacles | null) {
  let nearest: Entity | undefined;
  let nearestDistanceSq = Infinity;

  characterStatus.position.toArray(from);
  for (const entity of world.query(interactables)) {
    const { radius } = entity.get(Interactable)!;
    const position = entity.get(Position)!;
    const distanceSq = characterStatus.position.distanceToSquared(position);
    if (distanceSq >= radius * radius || distanceSq >= nearestDistanceSq) continue;

    // Above its base, which can touch the ground and would never be in sight
    vec3.set(to, position.x, position.y + 0.45, position.z);
    if (obstacles && obstacles.cast(from, to, 0) < 1) continue;

    nearest = entity;
    nearestDistanceSq = distanceSq;
  }
  return nearest;
}

/** Moves `IsFocused` to the nearest interactable in reach and in sight, while the player has control. */
export const updateFocus = system((world, obstacles: Obstacles | null) => {
  const hasControl = useStatusStore.getState().controlsEnabled && !useCameraStore.getState().cinematicMode;
  moveTag(world, IsFocused, hasControl ? findNearest(world, obstacles) : undefined);
});
