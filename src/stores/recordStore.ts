import { create } from "zustand";
import { persist } from "zustand/middleware";

export type RecordStore = {
  /** Whether the player has ever got to the tower. Then a run can also start there. */
  towerReached: boolean;
  /** The one that ended the last run. */
  wave: number;
  /** The highest of all runs. */
  best: number;
  /** Whether the last run got farther than all before. */
  beaten: boolean;
};

/** Kept in the browser, the only things that go from one run to the next. */
export const useRecordStore = create<RecordStore>()(
  persist((): RecordStore => ({ towerReached: false, wave: 0, best: 0, beaten: false }), {
    name: "copied-city-record",
  }),
);

export const saveResult = (wave: number) =>
  useRecordStore.setState(({ best }) => ({ wave, best: Math.max(wave, best), beaten: wave > best }));
