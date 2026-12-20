import { createActions } from "koota";
import { remapClamp } from "math";
import { Health, LastHit } from "../combat/traits";
import { Position } from "../ecs/traits";
import { playSound } from "../sound/sounds";
import { useRecordStore } from "../stores/recordStore";
import { Time } from "../time/traits";
import { LAST_WAVE } from "../victory/config";
import { getStrength } from "../waves/config";
import { Wave } from "../waves/traits";
import { FIRST_DAMAGE, LOUD_DAMAGE, WAVE_REPAIR } from "./config";
import { Hologram } from "./traits";
import { getTower, isTowerLost } from "./values";

export const towerActions = createActions((world) => ({
  /** Gives the tower all of its `Health` back and turns its hologram off. */
  reset: () => {
    const tower = getTower(world);
    tower.remove(Hologram);
    tower.set(Health, ({ max }) => ({ value: max, max }));
    tower.set(LastHit, { time: -1e6 });
  },

  showHologram: () => {
    const tower = getTower(world);
    tower.add(Hologram({ shownAt: world.get(Time)!.elapsed }));
    playSound("hologram", tower.get(Position)!);
  },

  repair: (amount: number) => {
    getTower(world).set(Health, ({ value, max }) => ({ value: Math.min(value + amount, max), max }));
  },

  /** Gives a part of its `Health` back after a wave, if it has less than that. */
  restore: () => {
    const tower = getTower(world);
    const { value, max } = tower.get(Health)!;
    if (value < max * WAVE_REPAIR) tower.set(Health, { value: max * WAVE_REPAIR, max });
  },

  damage: (amount: number) => {
    if (isTowerLost(world)) return;
    const tower = getTower(world);
    const { number } = world.get(Wave)!;
    const isNew = useRecordStore.getState().best < LAST_WAVE;
    const part = isNew ? remapClamp(number, 1, LAST_WAVE, FIRST_DAMAGE, 1) : 1;
    const taken = amount * part * getStrength(number);
    tower.set(Health, ({ value, max }) => ({ value: Math.max(value - taken, 0), max }));
    tower.set(LastHit, { time: world.get(Time)!.elapsed });
    playSound("tower", tower.get(Position)!, Math.sqrt(Math.min(amount / LOUD_DAMAGE, 1)));
  },
}));
