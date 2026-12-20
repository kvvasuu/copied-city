import type { ShardsShape } from "../combat/traits";
import type { SoundName } from "../sound/config";

/** One kind of enemies. */
export interface EnemyConfig {
  /** In points of `Health`. */
  health: number;
  /** Of its middle over the ground, in meters. */
  height: number;
  /** Of the ball that shots hit, in meters. */
  hitRadius: number;
  shape: ShardsShape;
  armor?: ShardsShape;
  /** Once it has landed, in radians. With a quarter of a turn its front is ahead. */
  tilt?: number;
  /** How much dust it kicks up as it lands, and how slowly it rises after that. 1 without it. */
  weight?: number;
}

/** How an enemy shoots at the tower. */
export interface Gun {
  /** From its landing to its first shots, and then from the end of one series to the next, in seconds. */
  interval: number;
  /** How many shots come right after each other. */
  series: number;
  /** What a shot takes from the tower, in points of `Health`, and how big it is, as a multiple of the smallest one. */
  shotDamage: number;
  shotSize: number;
  shotSound: SoundName;
}
/** From one shot of a series to the next, in seconds. */
export const SERIES_INTERVAL = 0.3;

/** One that stays where it lands and shoots at the tower. */
export interface ShooterConfig extends EnemyConfig, Gun {
  /** From the tower, in meters. Nothing stands so close to it. */
  distance: { min: number; max: number };
}

/** Long in front and short behind. Lower it would fly into the rubble around the tower. */
export const RUNNER: EnemyConfig = {
  health: 40,
  height: 1.25,
  hitRadius: 0.65,
  shape: { radius: 0.36, front: 0.95, back: 0.45, spin: 5.5 },
  tilt: 1.65,
};
/** What it takes from the tower, in points of `Health`. */
export const RUNNER_DAMAGE = 10;
/** In meters per second. */
export const RUNNER_SPEED = 3;
/** Of what has to fit between the buildings on its way, in meters. */
export const RUNNER_RADIUS = 0.5;

/** Wide and flat. Only a ram in a jump gets so high. */
export const DRONE: ShooterConfig = {
  health: 60,
  height: 3.2,
  hitRadius: 0.75,
  shape: { radius: 0.75, front: 0.32, back: 0.5, spin: 2.2 },
  distance: { min: 11, max: 14 },
  interval: 2.5,
  series: 1,
  shotDamage: 4,
  shotSize: 1,
  shotSound: "enemyShot",
};
/** How far it flies to each side, in meters. */
export const DRONE_SWAY = 1.5;

/** Upright on the ground, as high as the player can jump. */
export const HEAVY: ShooterConfig = {
  health: 120,
  height: 1.5,
  hitRadius: 1,
  shape: { radius: 0.6, front: 1.3, back: 0.75, spin: 1.6 },
  armor: { radius: 0.95, front: 1.7, back: 1, spin: -0.8 },
  tilt: 0.15,
  weight: 1.7,
  distance: { min: 10, max: 12 },
  interval: 4,
  series: 1,
  shotDamage: 8,
  shotSize: 2,
  shotSound: "heavyShot",
};

/** Of their shots, in meters per second. Slow enough to watch. */
export const SHOT_SPEED = 9;

/** From the sky to the ground, in seconds and in meters per second. */
export const FALL_TIME = 1.1;
export const FALL_SPEED = 40;
/** How much lower it is with its front in the ground, in meters. */
export const STUCK_DEPTH = 0.6;
/** How long it stays there, and how long it then takes to rise, in seconds. */
export const REST_TIME = 0.35;
export const RISE_TIME = 0.45;

/** From a runner to the tower, in meters. */
export const EXPLODE_DISTANCE = 3.4;
/** From the player to a runner or a heavy one, in meters. Less than `RAM_DISTANCE`, so a dash comes first. */
export const TOUCH_DISTANCE = 1;
export const HEAVY_TOUCH_DISTANCE = 1.25;
