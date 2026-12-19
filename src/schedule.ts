import type { World } from "koota";
import { landShots, ramTargets, spreadBlasts, sway, updateDestroyed } from "./combat/systems";
import { endRun } from "./defeat/systems";
import {
  endWave,
  fireDrones,
  landDrones,
  landDroneShots,
  landRunners,
  moveRunners,
  spawnEnemies,
  touchPlayer,
} from "./enemies/systems";
import { collectDrops, removePickedUp } from "./items/systems";
import { recoverEnergy } from "./player/systems";
import { updateTraining } from "./training/systems";
import { celebrate } from "./victory/systems";

/** What happens in each frame, in this order, once the player has moved. */
const schedule = [
  sway,
  spawnEnemies,
  landRunners,
  landDrones,
  moveRunners,
  fireDrones,
  landDroneShots,
  touchPlayer,
  ramTargets,
  landShots,
  spreadBlasts,
  endWave,
  endRun,
  celebrate,
  updateDestroyed,
  recoverEnergy,
  updateTraining,
  collectDrops,
  removePickedUp,
];

export function runSchedule(world: World) {
  for (const system of schedule) system(world);
}
