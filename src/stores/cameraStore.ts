import type { Vector3Tuple } from "three";
import { create } from "zustand";
import type { CameraMode, PlayerView, Sight } from "../types";

export interface CameraStore {
  cameraMode: CameraMode;

  /** What the camera shows from up close instead of the player. */
  cameraTarget: Vector3Tuple | null;

  cinematicMode: boolean;

  sight: Sight | null;

  view: PlayerView;

  zoomed: boolean;
}

export const useCameraStore = create<CameraStore>(() => ({
  cameraMode: "menu",

  cameraTarget: null,

  cinematicMode: false,

  sight: null,

  view: "follow",

  zoomed: false,
}));
