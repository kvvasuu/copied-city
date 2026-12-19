import { createQuery, R, Self, type Entity, type World } from "koota";
import { Sphere, Vector3, type Ray, type Vector3Like } from "three";
import { Hittable } from "../combat/traits";
import { Position } from "../ecs/traits";
import { Lockable } from "../targeting/traits";

const hittables = createQuery(R(Position, Lockable, Hittable), Self);

const ball = new Sphere();
const point = new Vector3();
const nearest: { entity: Entity | undefined; distance: number } = { entity: undefined, distance: 0 };
let ray: Ray;
let shot: number | undefined;

function check(
  position: Vector3Like,
  { height }: { height: number },
  { radius, hitBy }: { radius: number; hitBy: number },
  entity: Entity,
) {
  if (hitBy === shot) return;
  ball.center.copy(position).y += height / 2;
  ball.radius = radius;
  if (!ray.intersectSphere(ball, point)) return;
  const distance = ray.origin.distanceTo(point);
  if (distance >= nearest.distance) return;
  nearest.entity = entity;
  nearest.distance = distance;
}

/**
 * The first `Hittable` on `way` within `reach`, and how far it is. Not the ones that a shot from `firedAt` has already hit.
 * The next call changes what this one returned.
 */
export default function castHittables(world: World, way: Ray, reach: number, firedAt?: number) {
  ray = way;
  shot = firedAt;
  nearest.entity = undefined;
  nearest.distance = reach;
  world.query(hittables).each(check);
  return nearest;
}
