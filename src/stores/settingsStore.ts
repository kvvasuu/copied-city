import { create } from "zustand";
import { persist } from "zustand/middleware";

export type SettingsStore = {
  /** Multiplies how far the mouse turns the camera. */
  sensitivity: number;
  /** Multiplies the camera shakes. */
  shake: number;
  fpsCounter: boolean;
};

/** Kept in the browser. */
export const useSettingsStore = create<SettingsStore>()(
  persist((): SettingsStore => ({ sensitivity: 1, shake: 1, fpsCounter: false }), { name: "copied-city-settings" }),
);
