import type { MeshObstaclesThree } from "@pmndrs/klipp/three";
import type { Entity } from "koota";
import { degreesToRadians, vec3, type Vec3 } from "math";
import { random } from "math/random";
import { createRef } from "react";
import { InstancedBufferAttribute, Ray, type Camera, type Object3D } from "three";
import castHittables from "../../combat/castHittables";
import { Hittable } from "../../combat/traits";
import { IsLocked, Lockable, Position, Velocity } from "../../ecs/traits";
import { gameTime } from "../../gameClock";
import { useCameraStore } from "../../stores/cameraStore";
import { UPGRADES } from "../../upgrades/config";
import { world } from "../../world";
import { characterStatus } from "../player/characterStatus";

/** In meters per second. */
export const SPEED = 60;
/** As far as the camera sees, in meters. */
export const RANGE = 100;
/** From the middle of the player to where a shot shows up, in meters. */
export const MUZZLE_DISTANCE = 0.4;
/** How far a shot can stray from the aim without a locked target or zoom. */
const SPREAD = Math.tan(degreesToRadians(5));
/** Shots that can be in the air at once with every upgrade, and some more for the bursts. */
export const COUNT = Math.ceil((RANGE / SPEED) * Math.max(...UPGRADES.fireRate.values)) + 3;

/** The middle of the player as each shot was fired, and the time it left from there. */
export const starts = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
/** The direction of each shot, and how far it gets. Zeros would have no direction. */
export const ways = new InstancedBufferAttribute(new Float32Array(COUNT * 4).fill(1), 4);

/** What stops the shots. */
export const shotObstacles = createRef<MeshObstaclesThree>();

/** Lets one more object stop the shots, also a hidden one. A `ref` that undoes it on unmount. */
export function blockShots(object: Object3D | null) {
  const obstacles = shotObstacles.current;
  if (!object || !obstacles) return;

  const update = (objects: Object3D[]) => {
    obstacles.objects = objects;
    obstacles.needsUpdate = true;
  };

  update([...obstacles.objects, object]);
  return () => update(obstacles.objects.filter((other) => other !== object));
}

const ray = new Ray();
const from = vec3.create();
const aim = vec3.create();
const eye = vec3.create();
const end = vec3.create();
const direction = vec3.create();
const stray = vec3.create();
const lead = vec3.create();
const normal = vec3.create();
let next = 0;

/** How far something gets from `origin` before it hits an obstacle. */
function findHit(origin: Vec3, direction: Vec3) {
  vec3.scaleAndAdd(end, origin, direction, RANGE);
  return (shotObstacles.current?.cast(origin, end, 0) ?? 1) * RANGE;
}

/** Sets `aim` to what is in the middle of the screen. */
function aimAhead(camera: Camera) {
  camera.position.toArray(eye);
  camera.getWorldDirection(ray.direction).toArray(direction);
  // From next to the player on, so nothing between it and the camera counts
  vec3.scaleAndAdd(eye, eye, direction, vec3.dot(vec3.subtract(aim, from, eye), direction));
  ray.origin.fromArray(eye);
  vec3.scaleAndAdd(aim, eye, direction, castHittables(world, ray, findHit(eye, direction)).distance);
}

/** Sets `aim` to where a shot fired now meets `target`. */
function aimAt(target: Entity) {
  target.get(Position)!.toArray(aim);
  aim[1] += target.get(Lockable)!.height / 2;
  const velocity = target.get(Velocity);
  if (velocity) vec3.scaleAndAdd(aim, aim, velocity.toArray(lead), vec3.distance(from, aim) / SPEED);
}

/** Lets a shot leave `from` there in this `direction`. */
function send(shot: number, time: number) {
  starts.setXYZW(shot, ...from, time);
  ways.setXYZW(shot, ...direction, findHit(from, direction));
  starts.needsUpdate = true;
  ways.needsUpdate = true;
}

/** Shoots from the player at the locked target, or else around what is in the middle of the screen. */
export function fire(camera: Camera) {
  characterStatus.renderPosition.toArray(from);
  const locked = world.queryFirst(IsLocked);
  if (locked) aimAt(locked);
  else aimAhead(camera);
  vec3.normalize(direction, vec3.subtract(direction, aim, from));
  if (!locked && !useCameraStore.getState().zoomed) {
    vec3.scaleAndAdd(direction, direction, random.inSphere(stray, Math.random), SPREAD);
    vec3.normalize(direction, direction);
  }

  send(next, gameTime.value - MUZZLE_DISTANCE / SPEED);
  next = (next + 1) % COUNT;
}

/** Lets a shot that has flown this `distance` bounce off something, and hit others on its new way. */
export function deflect(shot: number, distance: number, target: Entity) {
  vec3.set(from, starts.getX(shot), starts.getY(shot), starts.getZ(shot));
  vec3.set(direction, ways.getX(shot), ways.getY(shot), ways.getZ(shot));
  vec3.scaleAndAdd(from, from, direction, distance);

  target.get(Position)!.toArray(normal);
  normal[1] += target.get(Lockable)!.height / 2;
  vec3.normalize(normal, vec3.subtract(normal, from, normal));
  vec3.scaleAndAdd(direction, direction, normal, -2 * vec3.dot(direction, normal));

  send(shot, gameTime.value);
  // Otherwise it would hit the same one on its way out
  target.get(Hittable)!.hitBy = starts.getW(shot);
}
