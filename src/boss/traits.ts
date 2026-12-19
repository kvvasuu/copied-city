import { trait } from "koota";
import { spring } from "math/time";
import { JOIN_SIDE } from "./way";

/** The enemy of the last wave, a tank. It goes around the tower, and only a ram opens its armor. */
export const Boss = trait(() => ({
  /** Which of the `ROUNDS` it is in. */
  round: 0,
  /** When it starts to fight, in seconds of the game. Until then it lands and the camera shows it. */
  startsAt: 0,
  /** How much of the way to the circle is behind it, in meters. */
  driven: 0,
  /** Where it is on the circle, in radians around the tower from the z axis to the x axis. */
  side: JOIN_SIDE,
  /** Which way it goes there, 1 is ahead and -1 is back, and how fast it goes ahead in meters per second. */
  turn: 1,
  speed: spring.create(),
  /** When it calls the next runners, in seconds of the game. */
  callsAt: 0,
}));
