import { combatActions } from "./combat/actions";
import { resetCharacter } from "./components/player/characterStatus";
import { IsLocked } from "./ecs/traits";
import { enemyActions } from "./enemies/actions";
import { itemActions } from "./items/actions";
import { playerActions } from "./player/actions";
import { useCameraStore } from "./stores/cameraStore";
import { useStatusStore } from "./stores/statusStore";
import { trainingActions } from "./training/actions";
import { upgradeActions } from "./upgrades/actions";
import { world } from "./world";

export function startGame() {
  useStatusStore.setState({ gameStarted: true });
  useCameraStore.setState({ cameraMode: "gameplay" });
}

/** Opens the main menu, with everything where the game starts. */
export function quitToMenu() {
  world.queryFirst(IsLocked)?.remove(IsLocked);
  enemyActions(world).reset();
  itemActions(world).reset();
  trainingActions(world).reset();
  upgradeActions(world).reset();
  combatActions(world).resetTower();
  playerActions(world).reset();
  resetCharacter();

  useCameraStore.setState(useCameraStore.getInitialState());
  useStatusStore.setState(({ run }) => ({ gameStarted: false, paused: false, page: null, run: run + 1 }));
}
