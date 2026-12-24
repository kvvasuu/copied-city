import { trait, type Entity } from "koota";
import { spring, spring3 } from "math/time";

/** The pod that the player lost in the last run. There is at most one. */
export const Wreck = trait(() => ({
  /** The one it fell in. */
  wave: 0,
  /** Of the ground under it, in meters. */
  ground: 0,
  /** Where its middle is. */
  motion: spring3.create(),
  /** Where it looks, in radians from the z axis to the x axis. */
  heading: spring.create(),
  /** From 0 as it lies there to 1 as it flies. */
  power: spring.create(),
}));

/** It fights next to the player. */
export const Awake = trait(() => ({
  /** The one it goes out after, for good. */
  lastWave: 0,
  /** When it shoots next, in seconds of the game. */
  firesAt: 0,
  /** How many shots of the series are still to come. */
  left: 0,
  /** What it shoots at. */
  target: undefined as Entity | undefined,
}));
