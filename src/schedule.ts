import type { World } from "koota";
import { landShots, ramTargets, sway, updateDestroyed } from "./combat/systems";
import { endWave, landEnemies, moveRunners, spawnRunners, touchPlayer } from "./enemies/systems";
import { collectDrops, removePickedUp } from "./items/systems";
import { recoverEnergy } from "./player/systems";
import { updateTraining } from "./training/systems";

/** What happens in each frame, in this order, once the player has moved. */
const schedule = [
  sway,
  spawnRunners,
  landEnemies,
  moveRunners,
  touchPlayer,
  ramTargets,
  landShots,
  endWave,
  updateDestroyed,
  recoverEnergy,
  updateTraining,
  collectDrops,
  removePickedUp,
];

export function runSchedule(world: World) {
  for (const system of schedule) system(world);
}
