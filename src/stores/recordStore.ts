import type { Vec3 } from "math";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type RecordStore = {
  /** Whether the player has ever got to the tower. Then a run can also start there. */
  towerReached: boolean;
  /** Whether the player has ever dashed into armor. Until then the pod says how, once shots bounce off it. */
  armorBroken: boolean;
  /** The one that the last run got to. */
  wave: number;
  /** The highest of all runs. */
  best: number;
  /** The first one in the last run that no run before had got to, 0 without one. */
  beatenAt: number;
  /** The pod of the last lost run, with the wave it fell in and the ground it lies on. `null` once it's used. */
  wreck: { wave: number; position: Vec3 } | null;
};

/** Kept in the browser, the only things that go from one run to the next. */
export const useRecordStore = create<RecordStore>()(
  persist(
    (): RecordStore => ({ towerReached: false, armorBroken: false, wave: 0, best: 0, beatenAt: 0, wreck: null }),
    { name: "copied-city-record" },
  ),
);

/** The player has got to a wave. The first one starts a new run. */
export const saveWave = (wave: number) =>
  useRecordStore.setState(({ best, beatenAt }) => {
    const before = wave > 1 ? beatenAt : 0;
    return { wave, best: Math.max(wave, best), beatenAt: before || (wave > best ? wave : 0) };
  });
