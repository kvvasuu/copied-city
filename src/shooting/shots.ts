import type { Vec3 } from "math";
import { InstancedBufferAttribute } from "three";
import { MAX_SHOTS } from "./config";

/** Shots that fly straight on. Only their start is known, and the shader draws where they are. */
export interface Shots {
  /** How many can be in the air at once. */
  count: number;
  /** Where each shot starts, and when, in seconds of the game. */
  starts: InstancedBufferAttribute;
  /** The direction of each shot, and how far it gets. */
  ways: InstancedBufferAttribute;
  /** Which one is fired next, in place of the oldest. */
  next: number;
  /** When the newest one starts, in seconds of the game. */
  latest: number;
}

export function createShots(count: number): Shots {
  const starts = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
  // Zeros would have no direction
  const ways = new InstancedBufferAttribute(new Float32Array(count * 4).fill(1), 4);
  const shots = { count, starts, ways, next: 0, latest: 0 };
  clearShots(shots);
  return shots;
}

/** Lets a shot leave `from` there at this `time`, and go as far as its `reach`. */
export function setShot(shots: Shots, shot: number, from: Vec3, direction: Vec3, reach: number, time: number) {
  shots.starts.setXYZW(shot, ...from, time);
  shots.ways.setXYZW(shot, ...direction, reach);
  shots.starts.needsUpdate = true;
  shots.ways.needsUpdate = true;
  shots.latest = Math.max(shots.latest, time);
}

/** Fires one more shot, and returns which one it is. */
export function addShot(shots: Shots, from: Vec3, direction: Vec3, reach: number, time: number) {
  const shot = shots.next;
  setShot(shots, shot, from, direction, reach, time);
  shots.next = (shot + 1) % shots.count;
  return shot;
}

/** Takes every shot out of the air. */
export function clearShots(shots: Shots) {
  shots.latest = -1e6;
  for (let shot = 0; shot < shots.count; shot++) shots.starts.setW(shot, shots.latest);
  shots.starts.needsUpdate = true;
}

export const playerShots = createShots(MAX_SHOTS);
