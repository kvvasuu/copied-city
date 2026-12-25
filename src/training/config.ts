import type { Vec3 } from "math";
import type { ShardsShape } from "../combat/traits";
import { IS_TOUCH } from "../device";

/** In points of `Health`. With fingers the pod shoots on its own, so they last until the player has read what to do. */
export const DUMMY_HEALTH = IS_TOUCH ? 240 : 40;
/** Of the ball that shots hit, in meters. */
export const DUMMY_RADIUS = 0.6;
export const DUMMY_SHAPE: ShardsShape = { radius: 0.48, front: 0.66, back: 0.66, spin: 0.5 };
export const DUMMY_ARMOR: ShardsShape = { radius: 0.8, front: 1.05, back: 1.05, spin: -0.5 };

/** From the middle of the player to the middle of one that it bounces off, in meters. More with armor. */
export const TOUCH_DISTANCE = 0.95;
export const ARMOR_TOUCH_DISTANCE = 1.2;

/** On the small plaza next to the road, with nothing on the ground around it. */
export const TERMINAL_POSITION: Vec3 = [37.5, 0, 4.5];
/** The training ends once the player is this far from the terminal, in meters. */
export const LEAVE_DISTANCE = 22;

export interface DummyConfig {
  /** On the ground under it, where its drop lands. */
  position: Vec3;
  /** How high its middle is, in meters. */
  height: number;
  /** How far it goes to both sides. */
  way?: Vec3;
  leavesDrop?: boolean;
  armored?: boolean;
}

/** How long the player has to read what it doesn't have to do by itself, in seconds. */
export const READ_TIME = 3;

export type Lesson = "shoot" | "collect" | "lock" | "dash";

/** A stage ends with its last dummy. One without any ends once the player has done what it teaches. */
export const STAGES: { lesson: Lesson; dummies: DummyConfig[] }[] = [
  { lesson: "shoot", dummies: [{ position: [33.8, 0, 11.5], height: 1.3, leavesDrop: true }] },
  { lesson: "collect", dummies: [] },
  {
    lesson: "lock",
    dummies: [
      { position: [34.5, 0, 9.8], height: 1.6, way: [1.5, 0, 0] },
      { position: [40.3, 0, 6.8], height: 2.3, way: [1.1, 0, 0] },
    ],
  },
  { lesson: "dash", dummies: [{ position: [34.5, 0, 8], height: 1.3, armored: true }] },
];
