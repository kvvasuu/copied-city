import { clamp, degreesToRadians, remapClamp } from "math";
import { random } from "math/random";
import { LAST_WAVE } from "../victory/config";

/** Before every wave, in seconds. The screen shows its number then. */
export const BREAK_TIME = 3;

/** What comes in a wave. */
interface Plan {
  /** Of runners. */
  groups: number;
  /** Each comes with a group. */
  drones: number;
  heavies: number;
  /** From the last runner of a group to the next group, in seconds. About, as no two are the same. */
  pause: number;
}

/** The boss comes alone, and then calls some groups. */
const NOTHING: Plan = { groups: 0, drones: 0, heavies: 0, pause: 0 };

/** Before the last wave there is a bit more of everything each time. */
const planRun = (wave: number): Plan => ({
  groups: 4 + wave,
  drones: wave > 1 ? 1 + Math.round(0.6 * wave) : 0,
  heavies: wave > 2 ? Math.floor(wave / 2) : 0,
  pause: 3,
});

/** After it each wave is about something else, and then the boss comes back. More of it with each `turn`, from 0. */
const ENDLESS: ((turn: number) => Plan)[] = [
  (turn) => ({ groups: 14 + 3 * turn, drones: 0, heavies: 0, pause: 1.5 }),
  (turn) => ({ groups: 7 + turn, drones: 10 + 3 * turn, heavies: 0, pause: 2.4 }),
  (turn) => ({ groups: 7 + turn, drones: 2 + turn, heavies: 7 + turn, pause: 3 }),
];
const TURN_LENGTH = ENDLESS.length + 1;
/** The part of a pause that each turn takes from it. */
const SHORTER_PAUSE = 0.22;
/** After this turn no more of them come, so that waves don't get too long. They get stronger instead. */
const HARDEST_TURN = 2;
const HARDEST_WAVE = LAST_WAVE + (HARDEST_TURN + 1) * TURN_LENGTH;
/** How much each wave after that adds. */
const GROWTH = 0.1;

/** A multiple of the life of the enemies, and of what they take from the tower. */
export const getStrength = (wave: number) => 1 + GROWTH * Math.max(wave - HARDEST_WAVE, 0);

/** How many times the boss has come back by then. Not whole in a wave without it, and under 0 before the last one. */
export const getReturns = (wave: number) => (wave - LAST_WAVE) / TURN_LENGTH;
export const isBossWave = (wave: number) => wave >= LAST_WAVE && Number.isInteger(getReturns(wave));

export function getPlan(wave: number): Plan {
  if (isBossWave(wave)) return NOTHING;
  if (wave < LAST_WAVE) return planRun(wave);
  const index = wave - LAST_WAVE - 1;
  const turn = Math.min(Math.floor(index / TURN_LENGTH), HARDEST_TURN);
  const plan = ENDLESS[index % TURN_LENGTH](turn);
  return { ...plan, pause: plan.pause * (1 - SHORTER_PAUSE * turn) };
}

/**
 * How many enemies can be left as the next group comes. With more of them it waits, so that groups don't pile up on a
 * player who is already busy.
 */
export const getCrowd = (wave: number) => clamp(wave - 3, 3, HARDEST_WAVE - 3);
/** How likely an enemy is to leave a drop, from 0 to 1. Lower the more of them come. */
export const getDropChance = (wave: number) => remapClamp(wave, 1, 8, 0.3, 0.1);
/** How likely a group is to come right after the last one, from 0 to 1. */
const getRushChance = (wave: number) => remapClamp(wave, 1, 8, 0, 0.2);
/** One that is about as long as `pause`. Not the same each time, so it can't be expected. */
export const drawPause = (wave: number, pause: number) =>
  random.bool(Math.random, getRushChance(wave)) ? 0.5 : pause * random.float(Math.random, 0.5, 1.5);

/** How long the time is slow after the last kill, in seconds of the game. For the player about 4 times that. */
export const LAST_KILL_TIME = 0.35;

/** Where runners come down, from the tower, in meters. */
export const SPAWN_DISTANCE = { min: 13, max: 22 };
/** Of a runner that comes down, to the force field. In meters. */
export const FIELD_ROOM = 1;
/** A narrow group comes at least this far from the last one, in radians around the tower. */
export const MIN_TURN = degreesToRadians(60);
/** Nothing comes this close to the place right behind the tower, in radians around it. */
export const HIDDEN_TURN = degreesToRadians(35);
/** From the middle of the group that a heavy one comes with, in radians around the tower. */
export const HEAVY_TURN = degreesToRadians(35);
/** From one drone to another that comes with the same group, in radians around the tower. */
export const DRONE_TURN = degreesToRadians(30);
/** How much room a heavy one has to both sides, in radians around the tower. */
export const HEAVY_ROOM = degreesToRadians(11);
