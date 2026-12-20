import { system } from "koota";
import { characterStatus } from "../player/characterStatus";
import { useRecordStore } from "../stores/recordStore";
import { useStatusStore } from "../stores/statusStore";
import { Hologram } from "../tower/traits";
import { getTower } from "../tower/values";
import { Training } from "../training/traits";
import { GOALS, ROAD_START } from "./config";
import { Guide } from "./traits";

/** The one after the farthest goal that the player has got to, also one that flies back or has left some out. */
function findGoal() {
  const { x, z } = characterStatus.position;
  for (let i = GOALS.length - 2; i >= 0; i--) {
    const [nextX, , nextZ] = GOALS[i + 1].position;
    if (Math.hypot(x - nextX, z - nextZ) < GOALS[i].next) return i + 1;
  }
  return 0;
}

/**
 * Shows the player where to go, until the tower is defended. First to the training, unless the player has had it or has
 * ever got to the tower.
 */
export const guidePlayer = system((world) => {
  const guide = world.get(Guide)!;
  const { gameStarted } = useStatusStore.getState();
  const isTraining = world.get(Training)!.stage !== null;
  guide.trained = gameStarted && (guide.trained || isTraining);

  let goal: number | null = null;
  if (gameStarted && !isTraining && !getTower(world).has(Hologram)) {
    goal = findGoal();
    if (guide.trained || useRecordStore.getState().towerReached) goal = Math.max(goal, ROAD_START);
  }
  if (goal !== guide.goal) world.set(Guide, { trained: guide.trained, goal });
});
