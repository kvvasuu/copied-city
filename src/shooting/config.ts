import { degreesToRadians } from "math";
import { UPGRADES } from "../upgrades/config";
import { SERIES } from "../wreck/config";

/** Of the shots of the player, in meters per second. */
export const SPEED = 60;
/** As far as the camera sees, in meters. */
export const RANGE = 100;
/** From the middle of the player to where a shot shows up, in meters. */
export const MUZZLE_DISTANCE = 0.4;
/** The same for the wreck. Not as far, as shots that start at the same time count as one. */
export const WRECK_MUZZLE_DISTANCE = 0.6;
/** How far a shot can stray from the aim without a locked target or zoom. */
export const SPREAD = Math.tan(degreesToRadians(3));
/** Shots that can be in the air at once with every upgrade and two series of the wreck, and some more for the bursts. */
export const MAX_SHOTS = Math.ceil((RANGE / SPEED) * Math.max(...UPGRADES.fireRate.values)) + 2 * SERIES + 3;
