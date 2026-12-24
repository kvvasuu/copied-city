import { createWorld } from "koota";
import { Vector3 } from "three";
import { Health, LastHit } from "./combat/traits";
import { Position } from "./ecs/traits";
import { FALLEN_POD_POSITION, FALLEN_POD_REACH } from "./fallenPod/config";
import { IsFallenPod } from "./fallenPod/traits";
import { Guide } from "./guide/traits";
import { Interactable } from "./interaction/traits";
import { itemActions } from "./items/actions";
import { Energy } from "./player/traits";
import { Time } from "./time/traits";
import { TOWER_POSITION } from "./tower/config";
import { IsTower } from "./tower/traits";
import { trainingActions } from "./training/actions";
import { Training } from "./training/traits";
import { UpgradeLevels } from "./upgrades/traits";
import { Victory } from "./victory/traits";
import { Wave } from "./waves/traits";
import { wreckActions } from "./wreck/actions";

export const world = createWorld();
world.add(Energy, Guide, Time, Training, UpgradeLevels, Victory, Wave);

itemActions(world).reset();
trainingActions(world).reset();
wreckActions(world).reset();
world.spawn(IsTower, Health, LastHit, Position(new Vector3(...TOWER_POSITION)));
world.spawn(
  IsFallenPod,
  Interactable({ radius: FALLEN_POD_REACH }),
  Position(new Vector3(...FALLEN_POD_POSITION)),
);
