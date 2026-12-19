import { trait } from "koota";

/** An enemy that flies straight to the tower and blows up there. */
export const IsRunner = trait();

/** Falls from the sky, or rests in the ground after that. It gets there `at` this time, in seconds of the game. */
export const Landing = trait(() => ({ at: 0 }));

/** Of the world. Enemies come in groups, each from one side. */
export const Wave = trait(() => ({
  /** When the next one comes, in seconds of the game. */
  nextSpawn: Infinity,
  /** Where the group comes from, in radians around the tower from the z axis to the x axis. */
  side: 0,
  /** How many of the group are still to come. */
  left: 0,
}));
