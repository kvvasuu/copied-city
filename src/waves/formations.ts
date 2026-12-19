import { degreesToRadians, lerp } from "math";
import { random } from "math/random";

/** A way in which the runners of a group come. */
export interface Formation {
  /** The first wave that has it. */
  since: number;
  count: number;
  /** From one runner to the next, in seconds. */
  interval: number;
  /** How far it goes to both sides, in radians around the tower. */
  spread: number;
  /** Where in the `spread` each of them comes, from -1 to 1. */
  place: (index: number, count: number) => number;
}

/** From one side to the other, each somewhere in its own part. */
const inOrder = (index: number, count: number) => lerp(-1, 1, (index + Math.random()) / count);
const anywhere = () => random.float(Math.random, -1, 1);
const onBothSides = (index: number) => (index % 2 ? 1 : -1) * random.float(Math.random, 0.8, 1);

export const FORMATIONS: Formation[] = [
  // Close together
  { since: 1, count: 4, interval: 0.45, spread: degreesToRadians(25), place: inOrder },
  // Alone
  { since: 1, count: 3, interval: 1.3, spread: degreesToRadians(90), place: anywhere },
  // In a line, behind each other
  { since: 2, count: 5, interval: 0.5, spread: 0, place: () => 0 },
  // From two sides in turns
  { since: 3, count: 6, interval: 0.4, spread: degreesToRadians(60), place: onBothSides },
  // Around the tower
  { since: 4, count: 8, interval: 0.25, spread: degreesToRadians(110), place: inOrder },
  // All at once
  { since: 6, count: 7, interval: 0, spread: degreesToRadians(110), place: inOrder },
];

/** One of those that the wave can have, but not the `last` one again. */
export const drawFormation = (wave: number, last?: Formation) =>
  random.choice(
    Math.random,
    FORMATIONS.filter((formation) => formation.since <= wave && formation !== last),
  );
