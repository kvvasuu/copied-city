import { createActions, type Entity } from "koota";
import { Vector3, type Vector3Like } from "three";
import { findGround } from "../collision/colliders";
import { Position } from "../ecs/traits";
import { CameraShot, Interactable } from "../interaction/traits";
import { playSound } from "../sound/sounds";
import { Time } from "../time/traits";
import { Training } from "../training/traits";
import { DROP_LIFETIME, DROP_TIME, UPGRADE_HEIGHT, UPGRADE_TIME } from "./config";
import { Expires, IsDrop, IsHidden, IsPickable, PickedUp } from "./traits";

/** Over the rubble and under everything else, in meters. */
const SEARCH_HEIGHT = 2;
const above = new Vector3();

/** The place under a point, on the ground or on the rubble that lies there. */
function findPlace({ x, z }: Vector3Like) {
  const distance = findGround(above.set(x, SEARCH_HEIGHT, z), 0.1, SEARCH_HEIGHT + 1);
  return new Vector3(x, distance < Infinity ? SEARCH_HEIGHT - distance : 0, z);
}

export const itemActions = createActions((world) => {
  /** An upgrade for later. It is there before it shows up, so that its shaders can compile. */
  const hideUpgrade = () => world.spawn(IsPickable, IsHidden, Position, CameraShot({ height: UPGRADE_HEIGHT }));

  return {
    hideUpgrade,

    spawnDrop: (from: Vector3Like) => {
      const drop = world.spawn(IsPickable, IsDrop, Position(findPlace(from)));
      // In the training it waits for the player
      if (world.get(Training)!.stage === null) drop.add(Expires({ at: world.get(Time)!.elapsed + DROP_LIFETIME }));
    },

    /** Shows the hidden upgrade under a point. The player takes it with `E`. */
    showUpgrade: (from: Vector3Like) => {
      const upgrade = world.queryFirst(IsHidden);
      if (!upgrade) return;
      upgrade.get(Position)!.copy(findPlace(from));
      upgrade.remove(IsHidden);
      upgrade.add(Interactable({ radius: 3 }));
      playSound("appear", upgrade.get(Position)!);
    },

    /** Takes every item away, and hides an upgrade for the next time. */
    reset: () => {
      world.query(IsPickable).destroyAll();
      hideUpgrade();
    },

    /** Lets an item disappear after `delay` seconds. */
    pickUp: (item: Entity, delay = 0) => {
      const start = world.get(Time)!.elapsed + delay;
      item.remove(Interactable);
      item.add(PickedUp({ start, end: start + (item.has(IsDrop) ? DROP_TIME : UPGRADE_TIME) }));
    },
  };
});
