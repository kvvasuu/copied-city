import type { Vec3 } from "math";
import type { ShardsShape } from "../combat/traits";
import type { EnemyConfig, Gun } from "../enemies/config";

/** Only its model shows this. */
const NO_SHAPE: ShardsShape = { radius: 0, front: 0, back: 0, spin: 0 };
export const ARMOR = NO_SHAPE;

/** Half of its width and of its length, and its height without the antennas. In meters. */
export const SIZE: Vec3 = [2.31, 3.3, 2.85];

/** A tank. Its middle is where the gun is, so that its shots come out of that. Each return adds as much `health`. */
export const BOSS: EnemyConfig = { health: 2400, height: 2.45, hitRadius: 2.3, shape: NO_SHAPE, armor: ARMOR };

/** Where it always comes down, behind the force field. The player can't get there. */
export const LANDING_PLACE: Vec3 = [-16.5, 0, 25];
/** How high it starts, in meters. Any higher, and the camera over it would see that there is nothing around the city. */
export const DROP_HEIGHT = 24;
/**
 * How it comes, shot by shot, in seconds. It falls, rests with the camera still over it, and then just stands there.
 * The `front` and the `side` only show it the first time.
 */
export const INTRO = { fall: 1.6, rest: 0.7, front: 2, side: 1.7, pullBack: 1.1, far: 0.4 };
/** On its way from the landing place to the circle, in meters per second. */
export const WAY_SPEED = 5;

/** What a ram takes from it without its armor, in points of `Health`. */
export const RAM_DAMAGE = 120;
/** How long its armor stays open, in seconds. Shorter once it has lost what it can in this round. */
export const OPEN_TIME = 5;

/** Of its way around the tower, in meters. Nothing stands so close to it. */
export const CIRCLE_RADIUS = 11;
/** How long it takes to stop and to turn around, in seconds. */
export const TURN_TIME = 0.6;

interface Round extends Gun {
  /** In meters per second. */
  speed: number;
  /** From one group of runners that it calls to the next, in seconds. The first one comes as the round starts. */
  callInterval: number;
}

const SHOT = { shotDamage: 3, shotSize: 1.6, shotSound: "cannon" } as const;

/** It can lose the same part of its life in each of them. */
export const ROUNDS: Round[] = [
  { speed: 1.6, callInterval: 16, interval: 5, series: 3, ...SHOT },
  { speed: 2.4, callInterval: 14, interval: 4.5, series: 4, ...SHOT },
  { speed: 3.2, callInterval: 12, interval: 4, series: 5, ...SHOT },
];

/** How long it takes to fall apart, in seconds. */
export const FALL_APART_TIME = 1.4;
/** How long the time is slow then, in seconds of the game. About 4 times that for the player. */
export const SLOW_TIME = 0.7;
/** How fast the pieces of the others fly away from it as it blows up, in meters per second. */
export const SWEEP_SPEED = 7;
