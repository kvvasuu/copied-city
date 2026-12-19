import { createActions } from "koota";
import { Time } from "../time/traits";
import { Energy } from "./traits";

export const playerActions = createActions((world) => ({
  /** Takes energy from the pod. Without any left, it has to wait again for all of it. */
  loseEnergy: () => {
    const energy = world.get(Energy)!;
    energy.hits++;
    energy.hitAt = world.get(Time)!.elapsed;
  },

  reset: () => world.set(Energy, { hits: 0, hitAt: -1e6 }),
}));
