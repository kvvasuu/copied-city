import { createActions } from "koota";
import { enemyActions } from "../enemies/actions";
import { Time } from "../time/traits";
import { LAST_WAVE } from "../victory/config";
import { BREAK_TIME, getDrones, getGroups, getHeavies } from "./config";
import { drawFormation } from "./formations";
import { Wave } from "./traits";

export const waveActions = createActions((world) => {
  /** Lets the next wave come after a break. */
  const start = () => {
    const wave = world.get(Wave)!;
    const number = wave.number + 1;
    const startsAt = world.get(Time)!.elapsed + BREAK_TIME;
    const boss = number === LAST_WAVE;
    // Not in place, so that the title of the wave notices it
    world.set(Wave, {
      ...wave,
      number,
      // The boss comes alone, and then calls some groups
      groups: boss ? 0 : getGroups(number),
      drones: boss ? 0 : getDrones(number),
      heavies: boss ? 0 : getHeavies(number),
      boss,
      formation: drawFormation(number),
      nextSpawn: startsAt,
      startsAt,
      left: 0,
    });
  };

  return {
    start,

    /** No more enemies of this wave come. */
    stop: () => {
      const wave = world.get(Wave)!;
      wave.groups = wave.left = 0;
      wave.nextSpawn = Infinity;
    },

    /** Lets one more group come now, unless one is still coming. */
    callGroup: () => {
      const wave = world.get(Wave)!;
      if (wave.nextSpawn < Infinity) return;
      wave.groups = 1;
      wave.nextSpawn = world.get(Time)!.elapsed;
    },

    /** Takes every enemy away, and no new ones come. */
    reset: () => {
      enemyActions(world).clear();
      const nothing = { number: 0, groups: 0, drones: 0, heavies: 0, boss: false, left: 0 };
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
