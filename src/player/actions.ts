import { createActions } from "koota";
import { IsLocked } from "../ecs/traits";
import { useCameraStore } from "../stores/cameraStore";
import { useStatusStore } from "../stores/statusStore";
import { Time } from "../time/traits";
import { MAX_HITS } from "./config";
import { Energy } from "./traits";

export const playerActions = createActions((world) => ({
  /** Takes energy from the pod. Without any left, it has to wait again for all of it. */
  loseEnergy: () => {
    const energy = world.get(Energy)!;
    energy.hits++;
    energy.hitAt = world.get(Time)!.elapsed;
  },

  /** Takes all of it at once. */
  shutDown: () => world.set(Energy, { hits: MAX_HITS, hitAt: world.get(Time)!.elapsed }),

  reset: () => world.set(Energy, { hits: 0, hitAt: -1e6 }),

  /** Lets the player only watch from here on, until a player camera is back on screen. */
  watch: () => {
    world.queryFirst(IsLocked)?.remove(IsLocked);
    useCameraStore.setState({ cinematicMode: true });
    useStatusStore.setState({ controlsEnabled: false });
  },
}));
