import { degreesToRadians, remapClamp } from "math";
import type { ShardsShape } from "../combat/traits";

/** In points of `Health`. */
export const RUNNER_HEALTH = 40;
/** What it takes from the tower, in points of `Health`. */
export const RUNNER_DAMAGE = 10;
/** In meters per second. */
export const RUNNER_SPEED = 3;
/** How likely it is to leave a drop, from 0 to 1. */
export const RUNNER_DROP_CHANCE = 0.3;

/** Of its middle over the ground, in meters. Lower it would fly into the rubble around the tower. */
export const RUNNER_HEIGHT = 1.25;
/** Of the ball that shots hit, in meters. */
export const RUNNER_HIT_RADIUS = 0.65;
/** Of what has to fit between the buildings on its way, in meters. */
export const RUNNER_RADIUS = 0.5;
/** Long in front and short behind. */
export const RUNNER_SHAPE: ShardsShape = { radius: 0.36, front: 0.95, back: 0.45, spin: 5.5 };
/** With the front ahead and a bit down, in radians. */
export const RUNNER_TILT = 1.65;

/** From the sky to the ground, in seconds and in meters per second. */
export const FALL_TIME = 1.1;
export const FALL_SPEED = 40;
/** How much lower it is with its front in the ground, in meters. */
export const STUCK_DEPTH = 0.6;
/** How long it stays there, and how long it then takes to rise, in seconds. */
export const REST_TIME = 0.35;
export const RISE_TIME = 0.45;

/** In points of `Health`. */
export const DRONE_HEALTH = 60;
/** Of its middle over the ground, in meters. Only a ram in a jump gets there. */
export const DRONE_HEIGHT = 3.2;
/** Of the ball that shots hit, in meters. */
export const DRONE_HIT_RADIUS = 0.75;
/** Wide and flat. */
export const DRONE_SHAPE: ShardsShape = { radius: 0.75, front: 0.32, back: 0.5, spin: 2.2 };
/** From the tower, in meters. Nothing stands so close to it. */
export const DRONE_DISTANCE = { min: 11, max: 14 };
/** How far it flies to each side, in meters. */
export const DRONE_SWAY = 1.5;
/** From its landing to its first shot, and then from one to the next, in seconds. */
export const DRONE_INTERVAL = 2.5;
/** What its shot takes from the tower, in points of `Health`. */
export const DRONE_DAMAGE = 4;
/** In meters per second, slow enough to watch. */
export const DRONE_SHOT_SPEED = 9;

export const GROUP_SIZE = 4;
/** Between two enemies of a group, in seconds. */
export const SPAWN_INTERVAL = 0.45;
/** How many come in a wave. */
export const getGroups = (wave: number) => 2 + 2 * wave;
/** None in the first one. */
export const getDrones = (wave: number) => (wave > 1 ? Math.floor(wave / 2) + 1 : 0);
/** From the last enemy of a group to the next group, in seconds. Shorter until the fifth wave. */
export const getGroupInterval = (wave: number) => remapClamp(wave, 1, 5, 4.2, 3);
/** Before every wave, in seconds. The screen shows its number then. */
export const BREAK_TIME = 3;
/** How far a group is spread to both sides, in radians around the tower. */
export const GROUP_SPREAD = degreesToRadians(25);
/** At least this far from the last group and from the place right behind the tower, in radians. */
export const MIN_TURN = degreesToRadians(60);

/** From the tower, in meters. */
export const SPAWN_DISTANCE = { min: 13, max: 22 };
export const EXPLODE_DISTANCE = 3.4;
/** From the middle of the player, in meters. Less than `RAM_DISTANCE`, so a dash always rams first. */
export const TOUCH_DISTANCE = 1;
