import { Vector3 } from "three";

/** Pieces that fly away from one place. With an `amount` of 0 it only pushes the ones that already lie there. */
interface Burst {
  origin: Vector3;
  /** How far from the `origin` they start, along each axis. In meters. */
  spread: Vector3;
  /** The velocity that all of them get on top, in meters per second. */
  velocity: Vector3;
  amount: number;
  /** Of the fastest one, in meters per second. */
  speed: number;
  /** How far it pushes the pieces that already lie there, in meters, and how hard, in meters per second. */
  reach: number;
  push: number;
  /** Like the armor and the tower, and not dark like the enemies. */
  isLight: boolean;
}

/** What `<Debris>` hands to the graphics card in the next frame. */
export const debris = {
  bursts: [] as Burst[],
  /** Whether all the pieces go away before that. Also in the first frame, which gets the shaders ready. */
  cleared: true,
};

export const throwDebris = (burst: Burst) => void debris.bursts.push(burst);

export function pushDebris(origin: Vector3, reach: number, push: number) {
  const still = new Vector3();
  throwDebris({ origin, spread: still, velocity: still, amount: 0, speed: 0, reach, push, isLight: false });
}

export function clearDebris() {
  debris.bursts.length = 0;
  debris.cleared = true;
}
