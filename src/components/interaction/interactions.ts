import { impulseField, ImpulseShapes, type Obstacles } from "@pmndrs/klipp";
import type { Entity } from "koota";
import { vec3 } from "math";
import { moveTag } from "../../ecs/moveTag";
import { CameraShot, Interactable, IsFocused, Position } from "../../ecs/traits";
import { afterSeconds } from "../../gameClock";
import { itemActions } from "../../items/actions";
import { UPGRADE_TIME } from "../../items/config";
import { IsPickable } from "../../items/traits";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { trainingActions } from "../../training/actions";
import { IsTerminal } from "../../training/traits";
import { world } from "../../world";
import { characterStatus } from "../player/characterStatus";

/** How long the camera has to get to its shot before the item disappears, in seconds. */
const SHOT_DELAY = 1;

const from = vec3.create();
const to = vec3.create();

function findNearest(obstacles: Obstacles | null) {
  let nearest: Entity | undefined;
  let nearestDistanceSq = Infinity;

  characterStatus.position.toArray(from);
  for (const entity of world.query(Interactable, Position)) {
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

/** Moves `IsFocused` to the nearest interactable in reach and in sight, or takes it away while the player has no control. */
export function updateFocus(obstacles: Obstacles | null) {
  const hasControl = useStatusStore.getState().controlsEnabled && !useCameraStore.getState().cinematicMode;
  moveTag(IsFocused, hasControl ? findNearest(obstacles) : undefined);
}

export function interactWithFocused() {
  const entity = world.queryFirst(IsFocused);
  if (!entity) return;
  entity.remove(IsFocused);

  const shot = entity.get(CameraShot);
  if (shot) {
    const { x, y, z } = entity.get(Position)!;
    useCameraStore.setState({ cameraTarget: [x, y + shot.height, z], cinematicMode: true });
    // Until the item is gone
    afterSeconds(SHOT_DELAY + UPGRADE_TIME, () => useCameraStore.setState({ cameraTarget: null, cinematicMode: false }));
  }

  if (entity.has(IsTerminal)) trainingActions(world).start();

  if (entity.has(IsPickable)) {
    const position = entity.get(Position)!.toArray();
    const delay = shot ? SHOT_DELAY : 0;
    itemActions(world).pickUp(entity, delay);
    afterSeconds(delay, () => impulseField.generate({ position, shape: ImpulseShapes.explosion, duration: 0.8 }));
  }
}
