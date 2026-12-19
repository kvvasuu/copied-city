/** What happens after the last hit of the tower, in seconds from it. First some blasts on the tower. */
export const BLASTS_TIME = 0.6;
export const BLASTS = 6;
export const BLAST_INTERVAL = 0.16;
/** Then it falls apart, and most of it lands. */
export const COLLAPSE_TIME = 1.6;
export const LANDING_TIME = 2.8;
/** The pod loses its energy, and the screen of the defeat opens. */
export const SHUTDOWN_TIME = 3.6;
export const END_TIME = 4.6;

/** Of the player that the collapse throws away, from closer than this. In meters and meters per second. */
export const THROW_RADIUS = 9;
export const THROW_SPEED = 12;
export const THROW_LIFT = 5;
/** Of the enemies, whose pieces fly away from the tower. */
export const SWEEP_SPEED = 7;
