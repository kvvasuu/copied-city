import { clearDebris } from "./debris/bursts";
import { itemActions } from "./items/actions";
import { playerActions } from "./player/actions";
import { useCameraStore } from "./stores/cameraStore";
import { useStatusStore, type StatusStore } from "./stores/statusStore";
import { targetingActions } from "./targeting/actions";
import { timeActions } from "./time/actions";
import { towerActions } from "./tower/actions";
import { trainingActions } from "./training/actions";
import { upgradeActions } from "./upgrades/actions";
import { victoryActions } from "./victory/actions";
import { waveActions } from "./waves/actions";
import { world } from "./world";
import { wreckActions } from "./wreck/actions";

export function startGame() {
  useStatusStore.setState({ gameStarted: true });
  useCameraStore.setState({ cameraMode: "gameplay" });
}

/** Puts everything where a run starts. */
function reset(start: StatusStore["start"]) {
  useStatusStore.setState(({ run }) => ({ paused: false, page: null, run: run + 1, start }));
  timeActions(world).reset();
  targetingActions(world).release();
  waveActions(world).reset();
  itemActions(world).reset();
  trainingActions(world).reset();
  upgradeActions(world).reset();
  towerActions(world).reset();
  victoryActions(world).reset();
  playerActions(world).reset();
  wreckActions(world).reset();
  clearDebris();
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
  towerActions(world).showHologram();
  waveActions(world).start();
}
