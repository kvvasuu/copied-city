import { MeshObstaclesThree } from "@pmndrs/klipp/three";
import type { RefObject } from "react";
import { create } from "zustand";

export type MainStore = {
  terrain: RefObject<MeshObstaclesThree> | null;
};

export const useMainStore = create<MainStore>(() => ({
  terrain: null,
}));
