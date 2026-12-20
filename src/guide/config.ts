import type { Vec3 } from "math";

/** Where a line to the sky leads the player: to the terminal of the training, then by the road to the tower. */
export const GOALS: {
  position: Vec3;
  /** Once the player is this close to the next one, that one is shown. In meters. */
  next: number;
}[] = [
  // Over the terminal
  { position: [37.5, 1.9, 4.5], next: 11 },
  { position: [24.5, 0, 10.5], next: 28 },
  { position: [4, 0, 21.5], next: 21.5 },
  { position: [-13, 0, 22.5], next: 17.5 },
  { position: [-20.5, 0, 11], next: 0 },
];
/** The first one after the training. */
export const ROAD_START = 1;
