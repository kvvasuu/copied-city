/** How long something destroyed takes to fall apart, in seconds. */
export const DESTROY_TIME = 0.9;

/** From the middle of the player to the middle of what it rams, in meters. */
export const RAM_DISTANCE = 1.3;
/** How fast the pieces fly on, as a part of the speed of the player. */
export const RAM_THROW = 0.3;
/** Of something whose armor a ram breaks, as a part of the speed of the player. It stops after that for a moment. */
export const ARMOR_PUSH = 0.2;
/** The same from a blast next to it, in meters per second. */
export const ARMOR_BLAST_PUSH = 3;
export const STAGGER_TIME = 0.9;
/** Of a player that bounces off the armor, back and up, in meters per second. */
export const RECOIL_SPEED = 7;
export const RECOIL_LIFT = 3.5;
/** How far a ram pushes the cameras, in meters for each meter per second of the player. */
export const RAM_PUSH = 0.01;

/** From the player to what blows up, in meters. */
export const BLAST_RADIUS = 3.5;
/** Of a player that a blast throws, away from it and up, in meters per second. */
export const BLAST_SPEED = 9;
export const BLAST_LIFT = 1.5;

/** From what blows up to what it takes with it, in meters per second. Slow enough to see one after the other. */
export const CHAIN_SPEED = 12;

/** What the tower has at least after each wave, as a part of all its `Health`. */
export const WAVE_REPAIR = 0.5;

/** Of the swaying, in radians per second. */
export const SWAY_SPEED = 1.2;
