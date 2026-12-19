import { combatActions } from "./combat/actions";
import { resetCharacter } from "./components/player/characterStatus";
import { IsLocked } from "./ecs/traits";
import { enemyActions } from "./enemies/actions";
import { itemActions } from "./items/actions";
import { playerActions } from "./player/actions";
import { useCameraStore } from "./stores/cameraStore";
import { useStatusStore, type StatusStore } from "./stores/statusStore";
import { trainingActions } from "./training/actions";
import { upgradeActions } from "./upgrades/actions";
import { victoryActions } from "./victory/actions";
import { world } from "./world";

export function startGame() {
  useStatusStore.setState({ gameStarted: true });
  useCameraStore.setState({ cameraMode: "gameplay" });
}

/** Puts everything where a run starts. */
function reset(start: StatusStore["start"]) {
  useStatusStore.setState(({ run }) => ({ paused: false, page: null, run: run + 1, start }));
  world.queryFirst(IsLocked)?.remove(IsLocked);
  enemyActions(world).reset();
  itemActions(world).reset();
  trainingActions(world).reset();
  upgradeActions(world).reset();
  combatActions(world).resetTower();
  victoryActions(world).reset();
  playerActions(world).reset();
  resetCharacter();
}

/** Opens the main menu. */
export function quitToMenu() {
  reset("road");
  useCameraStore.setState(useCameraStore.getInitialState());
  useStatusStore.setState({ gameStarted: false });
}

/** Starts with the first wave, at the tower. */
export function startAtTower() {
  reset("tower");
  useStatusStore.setState({ gameStarted: true });
  const { view } = useCameraStore.getState();
  useCameraStore.setState({ ...useCameraStore.getInitialState(), cameraMode: "gameplay", view });
  combatActions(world).showHologram();
  enemyActions(world).startWave();
}
