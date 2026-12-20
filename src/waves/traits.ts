import { trait } from "koota";
import { Vector3 } from "three";
import { FORMATIONS } from "./formations";

/** Of the world. The enemies of a wave come in groups, each from one side. */
export const Wave = trait(() => ({
  /** From 1, and 0 before the first one. */
  number: 0,
  /** How many groups are still to come. */
  groups: 0,
  /** How many drones and heavy ones are still to come, each with another group. */
  drones: 0,
  heavies: 0,
  /** About how long it takes from one group to the next, in seconds. */
  pause: 0,
  /** Whether the boss is still to come, instead of all of them. */
  boss: false,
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
