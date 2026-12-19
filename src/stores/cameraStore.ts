import type { Vector3Tuple } from "three";
import { create } from "zustand";
import type { CameraMode, PlayerView } from "../types";

export interface CameraStore {
  cameraMode: CameraMode;

  /** What the camera shows from up close instead of the player. */
  cameraTarget: Vector3Tuple | null;

  cinematicMode: boolean;

  /** The camera shows the tower before the enemies come. */
  towerShot: boolean;

  view: PlayerView;

  zoomed: boolean;
}

export const useCameraStore = create<CameraStore>(() => ({
  cameraMode: "menu",

  cameraTarget: null,

  cinematicMode: false,

  towerShot: false,

  view: "follow",

  zoomed: false,
}));
