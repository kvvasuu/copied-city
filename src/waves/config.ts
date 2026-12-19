import { degreesToRadians, remapClamp } from "math";
import { random } from "math/random";

/** Before every wave, in seconds. The screen shows its number then. */
export const BREAK_TIME = 3;

/** How many groups of runners come in a wave. */
export const getGroups = (wave: number) => 4 + wave;
/** None in the first one. */
export const getDrones = (wave: number) => (wave > 1 ? 1 + Math.round(0.6 * wave) : 0);
/** None in the first two. */
export const getHeavies = (wave: number) => (wave > 2 ? Math.floor(wave / 2) : 0);
/**
 * How many enemies can be left as the next group comes. With more of them it waits, so that groups don't pile up on a
 * player who is already busy.
 */
export const getCrowd = (wave: number) => Math.max(3, wave - 3);
/** How likely an enemy is to leave a drop, from 0 to 1. Lower the more of them come. */
export const getDropChance = (wave: number) => remapClamp(wave, 1, 8, 0.3, 0.1);
/** How likely a group is to come right after the last one, from 0 to 1. */
const getRushChance = (wave: number) => remapClamp(wave, 1, 8, 0, 0.2);
/** From the last runner of a group to the next group, in seconds. Not the same each time, so it can't be expected. */
export const drawPause = (wave: number) =>
  random.bool(Math.random, getRushChance(wave)) ? 0.5 : random.float(Math.random, 1.5, 4.5);

/** How long the time is slow after the last kill, in seconds of the game. For the player about 4 times that. */
export const LAST_KILL_TIME = 0.35;

/** Where runners come down, from the tower, in meters. */
export const SPAWN_DISTANCE = { min: 13, max: 22 };
/** Of a runner that comes down, to the force field. In meters. */
export const FIELD_ROOM = 1;
/** A narrow group comes at least this far from the last one, in radians around the tower. */
export const MIN_TURN = degreesToRadians(60);
/** Nothing comes this close to the place right behind the tower, in radians around it. */
export const HIDDEN_TURN = degreesToRadians(35);
/** From the middle of the group that a heavy one comes with, in radians around the tower. */
export const HEAVY_TURN = degreesToRadians(35);
/** How much room a heavy one has to both sides, in radians around the tower. */
export const HEAVY_ROOM = degreesToRadians(11);
