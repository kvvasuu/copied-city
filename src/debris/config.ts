// To tune by eye: how many pieces there are, what they look like and how far they fly

/**
 * What something with a radius of half a meter leaves. A runner leaves 0.6 of that, and a heavy one with
 * its armor 4 times as much.
 */
export const PIECES = 12;
/** What the tower leaves as it falls apart. */
export const TOWER_PIECES = 400;
/**
 * How many can lie around. After that the oldest ones shrink and make room for new ones. A late wave leaves
 * about 500.
 */
export const MAX_PIECES = 600;
/** From the middle of a piece to its tip, in meters. Most are closer to the smallest. */
export const PIECE_SIZE = { min: 0.06, max: 0.12 };
/**
 * Dust covers them after a while, so that they don't stand out on the light ground. With an `amount` of 1 nothing is
 * left of their own color. The times are in seconds since they flew off.
 */
export const DUST = { color: "#b8b4a8", amount: 0.85, start: 1, end: 7 };

/** The fastest pieces of what was shot, of what blew up and of the tower, in meters per second. */
export const SPEED = { shot: 5, blast: 9, tower: 7 };
/** How far each of these and a landing of the pod push the pieces that already lie there, in meters. */
export const REACH = { shot: 1.5, blast: 3.5, tower: 8, landing: 3 };
/** How hard, in meters per second. The hardest landing, which is from higher than a jump. */
export const PUSH = { burst: 7, landing: 8 };
/** How far from the pod a dash kicks pieces away, in meters, and how hard. */
export const KICK_REACH = 1.3;
export const KICK = 15;

// How they move. It looks right like this, so there is less to tune

/** In meters per second squared. */
export const GRAVITY = 14;
/** What is left of the speed into a surface as they bounce off, and of the speed along it. */
export const BOUNCE = 0.35;
export const SLIDE = 0.72;
/** On the ground they stop when they are slower than this, in meters per second. */
export const REST_SPEED = 0.45;
/** How fast they turn to their flat side there, as a part of the way per second. */
export const SETTLE = 12;
/** What is higher than this over a piece is a wall, in meters. */
export const STEP = 0.35;
/** The part of `MAX_PIECES` that shrinks before new ones take their place. */
export const SHRINKING = 0.15;
