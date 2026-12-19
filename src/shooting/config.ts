import { degreesToRadians } from "math";
import { UPGRADES } from "../upgrades/config";

/** Of the shots of the player, in meters per second. */
export const SPEED = 60;
/** As far as the camera sees, in meters. */
export const RANGE = 100;
/** From the middle of the player to where a shot shows up, in meters. */
export const MUZZLE_DISTANCE = 0.4;
/** How far a shot can stray from the aim without a locked target or zoom. */
export const SPREAD = Math.tan(degreesToRadians(5));
/** Shots that can be in the air at once with every upgrade, and some more for the bursts. */
export const MAX_SHOTS = Math.ceil((RANGE / SPEED) * Math.max(...UPGRADES.fireRate.values)) + 3;
