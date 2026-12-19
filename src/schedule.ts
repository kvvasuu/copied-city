import type { World } from "koota";
import { landShots, moveStaggered, ramTargets, spreadBlasts, sway, updateDestroyed } from "./combat/systems";
import { endRun } from "./defeat/systems";
import {
  endWave,
  fireShooters,
  landDrones,
  landEnemyShots,
  landOnGround,
  moveRunners,
  spawnEnemies,
  touchPlayer,
} from "./enemies/systems";
import { collectDrops, removeExpired, removePickedUp } from "./items/systems";
import { recoverEnergy } from "./player/systems";
import { updateTraining } from "./training/systems";
import { celebrate } from "./victory/systems";

/** What happens in each frame, in this order, once the player has moved. */
const schedule = [
  sway,
  spawnEnemies,
  landOnGround,
  landDrones,
  moveRunners,
  moveStaggered,
  fireShooters,
  landEnemyShots,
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
  removeExpired,
  removePickedUp,
];

export function runSchedule(world: World) {
  for (const system of schedule) system(world);
}
