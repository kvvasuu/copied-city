import { createActions } from "koota";
import { Object3D } from "three";
import { playSound } from "../sound/sounds";
import { useCameraStore } from "../stores/cameraStore";
import { useStatusStore } from "../stores/statusStore";
import { targetingActions } from "../targeting/actions";
import { Time } from "../time/traits";
import { characterStatus, STARTS } from "./characterStatus";
import { MAX_HITS } from "./config";
import { Energy } from "./traits";

export const playerActions = createActions((world) => ({
  /** Takes energy from the pod. Without any left, it has to wait again for all of it. */
  loseEnergy: () => {
    const energy = world.get(Energy)!;
    energy.hits++;
    energy.hitAt = world.get(Time)!.elapsed;
    playSound("hurt");
    if (energy.hits === MAX_HITS) playSound("powerDown");
  },

  /** Takes all of it at once. */
  shutDown: () => {
    world.set(Energy, { hits: MAX_HITS, hitAt: world.get(Time)!.elapsed });
    playSound("powerDown");
  },

  /** Puts the player where the run starts, standing still, with all of the energy. */
  reset: () => {
    world.set(Energy, { hits: 0, hitAt: -1e6 });
    const { position, rotationY } = STARTS[useStatusStore.getState().start];
    characterStatus.position.copy(position);
    characterStatus.renderPosition.copy(position);
    characterStatus.quaternion.setFromAxisAngle(Object3D.DEFAULT_UP, rotationY);
    characterStatus.linvel.set(0, 0, 0);
    characterStatus.blast.set(0, 0, 0);
    characterStatus.recoil.set(0, 0, 0);
    characterStatus.dashing = false;
    characterStatus.dashReset = false;
  },

  /** Lets the player only watch from here on, until a player camera is back on screen. */
  watch: () => {
    targetingActions(world).release();
    useCameraStore.setState({ cinematicMode: true });
    useStatusStore.setState({ controlsEnabled: false });
  },
}));
