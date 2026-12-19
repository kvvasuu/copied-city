import { vec3, type Vec3 } from "math";
import { InstancedBufferAttribute } from "three";
import type { ShooterConfig } from "./config";

/** Shots that can be in the air at once. */
export const COUNT = 16;

/** Where each shot starts, and when, in seconds of the game. */
export const starts = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
/** The direction of each shot, and how far it gets. Zeros would have no direction. */
export const ways = new InstancedBufferAttribute(new Float32Array(COUNT * 4).fill(1), 4);
/** How big each shot is, as a multiple of the smallest one. */
export const sizes = new InstancedBufferAttribute(new Float32Array(COUNT), 1);
/** What each shot takes from the tower, in points of `Health`. */
export const damages = new Float32Array(COUNT);

const way = vec3.create();
let next = 0;

/** Shoots `from` an enemy, and stops at `to`. */
export function fireEnemyShot(from: Vec3, to: Vec3, time: number, { shotDamage, shotSize }: ShooterConfig) {
  const distance = vec3.distance(from, to);
  vec3.normalize(way, vec3.subtract(way, to, from));
  starts.setXYZW(next, ...from, time);
  ways.setXYZW(next, ...way, distance);
  sizes.setX(next, shotSize);
  damages[next] = shotDamage;
  starts.needsUpdate = true;
  ways.needsUpdate = true;
  sizes.needsUpdate = true;
  next = (next + 1) % COUNT;
}

/** Takes every shot out of the air. */
export function clearEnemyShots() {
  for (let shot = 0; shot < COUNT; shot++) starts.setW(shot, -1e6);
  starts.needsUpdate = true;
}
clearEnemyShots();
