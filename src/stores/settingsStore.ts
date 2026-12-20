import { create } from "zustand";
import { persist } from "zustand/middleware";

export const NORMAL_VOLUME = 0.7;

export type SettingsStore = {
  /** Multiplies how far the mouse turns the camera. */
  sensitivity: number;
  /** Of all the sounds, from 0 to 1. */
  volume: number;
  /** Multiplies the camera shakes. */
  shake: number;
  fpsCounter: boolean;
};

/** Kept in the browser. */
export const useSettingsStore = create<SettingsStore>()(
  persist((): SettingsStore => ({ sensitivity: 1, volume: NORMAL_VOLUME, shake: 1, fpsCounter: false }), {
    name: "copied-city-settings",
  }),
);
