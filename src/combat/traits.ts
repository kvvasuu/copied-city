import { trait } from "koota";
import { Box3, Vector3 } from "three";

export const Health = trait({ value: 100, max: 100 });

/** A ball around the middle of its `Lockable` that shots hit. */
export const Hittable = trait(() => ({
  radius: 0.5,
  /** When the last shot that hit it was fired, in seconds of the game. One that flies through hits it only once. */
  hitBy: -1e6,
}));

/** Goes around something until a ram or a blast breaks it. Shots bounce off it. */
export const Armored = trait(() => ({
  shape: { radius: 1, front: 1, back: 1, spin: 0 } as ShardsShape,
  /** When its pieces start to come together, in seconds of the game. */
  closedAt: 0,
}));
/** A shot has bounced off its armor. */
export const HasDeflected = trait();

/** Pushed back as its armor broke. It can't do anything until the `end`, in seconds of the game. */
export const Staggered = trait(() => ({ push: new Vector3(), end: 0 }));

/** Too big for a ram to destroy it at once or to push it back. Blasts do nothing to it. */
export const Sturdy = trait(() => ({
  /** What a ram takes from it without its armor, in points of `Health`. */
  ramDamage: 0,
  /** How long it can't do anything after its armor broke, in seconds. */
  staggerTime: 0,
}));

/**
 * A box on the ground that turns with the `heading` of its `Shards`. The player bounces off it and rams it there, not at
 * the ball that shots hit.
 */
export const Solid = trait(() => new Box3());

/** How likely it is to leave a drop, from 0 to 1. Without it there is none. */
export const DropChance = trait({ value: 1 });

/** In seconds of the game. */
export const LastHit = trait(() => ({ time: -1e6 }));

/**
 * When something starts to fall apart and when it's gone, in seconds of the game. With `blast` at 1 it blows up. It takes
 * what is closer than its `reach` with it, in meters.
 */
export const Destroyed = trait({ start: 0, end: 0, blast: 0, reach: 0 });

/** Eight pieces around a glowing core, with their corners this far from the middle. In meters. */
export interface ShardsShape {
  radius: number;
  front: number;
  back: number;
  /** In radians per second. */
  spin: number;
}

/** How something looks, with its middle at `height` over its `Position`. Made of pieces that `<Shards>` draws. */
export const Shards = trait(() => ({
  shape: { radius: 0.5, front: 0.5, back: 0.5, spin: 0 } as ShardsShape,
  height: 1,
  /** Where it goes, in radians from the z axis to the x axis. */
  heading: 0,
  /** In radians. Without it the front is up, with a quarter of a turn it's ahead. */
  tilt: 0,
  /** In seconds of the game. */
  appearedAt: 0,
  /** When it shoots next, in seconds of the game. It glows up before that. */
  firesAt: 1e6,
  /** Light pieces without a core. */
  isArmor: false,
}));

/** Has a model of its own that also shows how its armor breaks. Then only the rest of its `Shards` counts. */
export const HasModel = trait();

/** When each two of its eight pieces fell off, in seconds of the game. They do with every quarter of lost `Health`. */
export const LostPieces = trait(() => ({ at: [1e6, 1e6, 1e6, 1e6] }));

/** Goes from `middle` by `way`, back, and as far to the other side. It starts `since` then, in seconds of the game. */
export const Sway = trait(() => ({ middle: new Vector3(), way: new Vector3(), since: 0 }));
