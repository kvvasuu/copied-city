import { trait } from "koota";
import { DRONE } from "./config";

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
