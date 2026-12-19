import { createActions, type Entity } from "koota";
import type { Vec3 } from "math";
import { Vector3 } from "three";
import { CameraShot, Interactable, Position } from "../ecs/traits";
import { Time } from "../time/traits";
import { DROP_TIME, UPGRADE_HEIGHT, UPGRADE_TIME } from "./config";
import { IsDrop, IsHidden, IsPickable, PickedUp } from "./traits";

export const itemActions = createActions((world) => {
  const spawnDrop = (position: Vec3) => world.spawn(IsPickable, IsDrop, Position(new Vector3(...position)));

  /** An upgrade that the player takes with `E` once it's revealed. */
  const spawnUpgrade = (position: Vec3) =>
    world.spawn(
      IsPickable,
      IsHidden,
      Position(new Vector3(...position)),
      CameraShot({ height: UPGRADE_HEIGHT }),
    );

  return {
    spawnDrop,
    spawnUpgrade,

    reveal: (item: Entity) => {
      item.remove(IsHidden);
      item.add(Interactable({ radius: 3 }));
    },

    removeItems: () => world.query(IsPickable).destroyAll(),

    /** Lets an item disappear after `delay` seconds. */
    pickUp: (item: Entity, delay = 0) => {
      const start = world.get(Time)!.elapsed + delay;
      item.remove(Interactable);
      item.add(PickedUp({ start, end: start + (item.has(IsDrop) ? DROP_TIME : UPGRADE_TIME) }));
    },
  };
});
