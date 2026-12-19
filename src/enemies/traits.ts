import { trait } from "koota";
import { DRONE, type Gun } from "./config";

/** The wave goes on until all of them are destroyed. */
export const IsEnemy = trait();
/** An enemy that flies straight to the tower and blows up there. */
export const IsRunner = trait();
/** A `Shooter` in the air. Its `Position` is on the ground under it. */
export const IsDrone = trait();
/** A `Shooter` on the ground that the player bounces off. */
export const IsHeavy = trait();

/** An enemy that shoots at the tower, and how many shots of the series are still to come. */
export const Shooter = trait(() => ({ gun: DRONE as Gun, left: DRONE.series }));

/**
 * Comes from the sky, or rests after that. It gets there `at` this time, in seconds of the game. The rest is from its
 * `EnemyConfig`.
 */
export const Landing = trait(() => ({ at: 0, tilt: 0, weight: 1 }));
