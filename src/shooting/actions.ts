import { createActions, type Entity } from "koota";
import { vec3, type Vec3 } from "math";
import { random } from "math/random";
import { Ray, type Camera } from "three";
import { Hittable } from "../combat/traits";
import { Position, Velocity } from "../ecs/traits";
import { characterStatus } from "../player/characterStatus";
import { playSound } from "../sound/sounds";
import { useCameraStore } from "../stores/cameraStore";
import { IsLocked, Lockable } from "../targeting/traits";
import { Time } from "../time/traits";
import castHittables from "./castHittables";
import { MUZZLE_DISTANCE, RANGE, SPEED, SPREAD } from "./config";
import { shotObstacles } from "./obstacles";
import { addShot, playerShots, setShot } from "./shots";

const ray = new Ray();
const from = vec3.create();
const aim = vec3.create();
const eye = vec3.create();
const end = vec3.create();
const direction = vec3.create();
const stray = vec3.create();
const lead = vec3.create();
const normal = vec3.create();

/** How far something gets from `origin` before it hits an obstacle. */
function findHit(origin: Vec3, direction: Vec3) {
  vec3.scaleAndAdd(end, origin, direction, RANGE);
  return (shotObstacles.current?.cast(origin, end, 0) ?? 1) * RANGE;
}

/** Sets `aim` to where a shot fired now meets `target`. */
function aimAt(target: Entity) {
  target.get(Position)!.toArray(aim);
  aim[1] += target.get(Lockable)!.height / 2;
  const velocity = target.get(Velocity);
  if (velocity) vec3.scaleAndAdd(aim, aim, velocity.toArray(lead), vec3.distance(from, aim) / SPEED);
}

export const shootingActions = createActions((world) => {
  /** Sets `aim` to what is in the middle of the screen. */
  const aimAhead = (camera: Camera) => {
    camera.position.toArray(eye);
    camera.getWorldDirection(ray.direction).toArray(direction);
    // From next to the player on, so nothing between it and the camera counts
    vec3.scaleAndAdd(eye, eye, direction, vec3.dot(vec3.subtract(aim, from, eye), direction));
    ray.origin.fromArray(eye);
    vec3.scaleAndAdd(aim, eye, direction, castHittables(world, ray, findHit(eye, direction)).distance);
  };

  return {
    /** Shoots from the player at the locked target, or else around what is in the middle of the screen. */
    fire: (camera: Camera) => {
      characterStatus.renderPosition.toArray(from);
      const locked = world.queryFirst(IsLocked);
      if (locked) aimAt(locked);
      else aimAhead(camera);
      vec3.normalize(direction, vec3.subtract(direction, aim, from));
      if (!locked && !useCameraStore.getState().zoomed) {
        vec3.scaleAndAdd(direction, direction, random.inSphere(stray, Math.random), SPREAD);
        vec3.normalize(direction, direction);
      }

      const time = world.get(Time)!.elapsed - MUZZLE_DISTANCE / SPEED;
      addShot(playerShots, from, direction, findHit(from, direction), time);
      playSound("shot");
    },

    /** Lets a shot that has flown this `distance` bounce off something, and hit others on its new way. */
    deflect: (shot: number, distance: number, target: Entity) => {
      const { starts, ways } = playerShots;
      vec3.set(from, starts.getX(shot), starts.getY(shot), starts.getZ(shot));
      vec3.set(direction, ways.getX(shot), ways.getY(shot), ways.getZ(shot));
      vec3.scaleAndAdd(from, from, direction, distance);

      target.get(Position)!.toArray(normal);
      normal[1] += target.get(Lockable)!.height / 2;
      vec3.normalize(normal, vec3.subtract(normal, from, normal));
      vec3.scaleAndAdd(direction, direction, normal, -2 * vec3.dot(direction, normal));

      setShot(playerShots, shot, from, direction, findHit(from, direction), world.get(Time)!.elapsed);
      // Otherwise it would hit the same one on its way out
      target.get(Hittable)!.hitBy = starts.getW(shot);
      playSound("deflect", target.get(Position)!);
    },
  };
});
