import type { Vec3 } from "math";

export const TOWER_POSITION: Vec3 = [-32, 0, -4];

/** The part of its `Health` that the tower has at least after a wave. */
export const WAVE_REPAIR = 0.5;

/** What takes this much of its `Health` at once sounds the loudest. */
export const LOUD_DAMAGE = 10;

/** Where the force field closes the plaza, along the z axis. The tower is on the side with the lower z. In meters. */
export const FIELD_Z = 17;
