import type { Vec3 } from "math";

/** From the tower to where a wreck lies, in meters. The tank drives by farther from it. */
export const PLACE = { min: 5, max: 7.5 };
/** The player can wake it up from this far, in meters. */
export const REACH = 2.8;

/** Of its middle over the ground as it lies there, in meters. */
export const LYING_HEIGHT = 0.07;
/** It first rises this high over that, in meters. */
export const RISE_HEIGHT = 1.3;
/** How long it takes to wake up, and to go out again, in seconds. */
export const WAKE_TIME = 0.6;
export const SLEEP_TIME = 0.35;

/** Where it flies next to the player, to the right, up and ahead as the camera sees it. In meters. */
export const SPOT: Vec3 = [-1.6, 0.75, 0.6];
/** Where there is no room for that, over the player. */
export const HIGH_SPOT: Vec3 = [0, 1.5, 0];
/** Of the room it needs on the way there, in meters. */
export const ROOM = 0.25;
/** How far it trails behind, and how fast it turns, in seconds. */
export const FOLLOW_TIME = 0.35;
export const TURN_TIME = 0.12;

/**
 * How many shots come right after each other, and the time from one to the next and between two series, in seconds. They
 * are as strong as the ones of the player and never miss, so more of them would win the wave without the player.
 */
export const SERIES = 3;
export const SHOT_INTERVAL = 0.11;
export const SERIES_INTERVAL = 1.8;
/** Without a target it looks for one after this long, in seconds. */
export const SEARCH_INTERVAL = 0.1;
