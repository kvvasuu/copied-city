import { createActions } from "koota";
import { enemyActions } from "../enemies/actions";
import { Time } from "../time/traits";
import { BREAK_TIME, getDrones, getGroups, getHeavies } from "./config";
import { drawFormation } from "./formations";
import { Wave } from "./traits";

export const waveActions = createActions((world) => {
  /** Lets the next wave come after a break. */
  const start = () => {
    const wave = world.get(Wave)!;
    const number = wave.number + 1;
    const startsAt = world.get(Time)!.elapsed + BREAK_TIME;
    // Not in place, so that the title of the wave notices it
    world.set(Wave, {
      ...wave,
      number,
      groups: getGroups(number),
      drones: getDrones(number),
      heavies: getHeavies(number),
      formation: drawFormation(number),
      nextSpawn: startsAt,
      startsAt,
      left: 0,
    });
  };

  return {
    start,

    /** Takes every enemy away, and no new ones come. */
    reset: () => {
      enemyActions(world).clear();
      const nothing = { number: 0, groups: 0, drones: 0, heavies: 0, left: 0 };
      world.set(Wave, { ...world.get(Wave)!, ...nothing, nextSpawn: Infinity, startsAt: Infinity });
    },

    /** Goes to the next wave without the rest of this one. Only for debugging. */
    skip: () => {
      if (world.get(Wave)!.number === 0) return;
      enemyActions(world).clear();
      start();
    },
  };
});
