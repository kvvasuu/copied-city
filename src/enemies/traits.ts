import { trait } from "koota";
import { Vector3 } from "three";
import { DRONE } from "./config";
import { FORMATIONS } from "./formations";

/** The wave goes on until all of them are destroyed. */
export const IsEnemy = trait();
/** An enemy that flies straight to the tower and blows up there. */
export const IsRunner = trait();
/** A `Shooter` in the air. Its `Position` is on the ground under it. */
export const IsDrone = trait();
/** A `Shooter` on the ground that the player bounces off. */
export const IsHeavy = trait();

/** An enemy that stays where it is and shoots at the tower. */
export const Shooter = trait(() => DRONE);

/**
 * Comes from the sky, or rests after that. It gets there `at` this time, in seconds of the game. The rest is from its
 * `EnemyConfig`.
 */
export const Landing = trait(() => ({ at: 0, tilt: 0, weight: 1 }));

/** Of the world. The enemies of a wave come in groups, each from one side. */
export const Wave = trait(() => ({
  /** From 1, and 0 before the first one. */
  number: 0,
  /** How many groups are still to come. */
  groups: 0,
  /** How many drones and heavy ones are still to come, each with another group. */
  drones: 0,
  heavies: 0,
  /** When the next enemy comes, in seconds of the game. `Infinity` once all of the wave have come. */
  nextSpawn: Infinity,
  /** When the first enemy of the wave comes, in seconds of the game. `Infinity` before the first wave. */
  startsAt: Infinity,
  /** How the group comes, and from where, in radians around the tower from the z axis to the x axis. */
  formation: FORMATIONS[0],
  side: 0,
  /** Whether it goes from there to the one side or the other, as 1 or -1. */
  turn: 1,
  /** How many of the group are still to come. */
  left: 0,
  /** Where the last enemy of the wave was. */
  end: new Vector3(),
}));
