import type { World } from "koota";
import { callRunners, closeBossArmor, endBoss, landBoss, moveBoss } from "./boss/systems";
import { moveStaggered, ramTargets, spreadBlasts, sway, touchSolids, updateDestroyed } from "./combat/systems";
import { leaveDebris } from "./debris/systems";
import { endRun } from "./defeat/systems";
import { fireShooters, landDrones, landEnemyShots, landOnGround, moveRunners, touchPlayer } from "./enemies/systems";
import { guidePlayer } from "./guide/systems";
import { collectDrops, removeExpired, removePickedUp } from "./items/systems";
import { recoverEnergy } from "./player/systems";
import { landShots } from "./shooting/systems";
import { endSlowMotion } from "./time/systems";
import { touchDummies, updateTraining } from "./training/systems";
import { celebrate } from "./victory/systems";
import { endWave, slowLastKill, spawnEnemies } from "./waves/systems";

/** What happens in each frame, in this order, once the player has moved. */
const schedule = [
  endSlowMotion,
  sway,
  spawnEnemies,
  landOnGround,
  landDrones,
  landBoss,
  moveRunners,
  moveStaggered,
  moveBoss,
  closeBossArmor,
  callRunners,
  fireShooters,
  landEnemyShots,
  touchPlayer,
  touchSolids,
  touchDummies,
  ramTargets,
  landShots,
  spreadBlasts,
  endBoss,
  slowLastKill,
  endWave,
  endRun,
  celebrate,
  leaveDebris,
  updateDestroyed,
  recoverEnergy,
  updateTraining,
  guidePlayer,
  collectDrops,
  removeExpired,
  removePickedUp,
];

export function runSchedule(world: World) {
  for (const system of schedule) system(world);
}
