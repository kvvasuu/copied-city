import { createQuery, Not, R, type World } from "koota";
import { deltaAngle, lerp, vec3 } from "math";
import { random } from "math/random";
import { Destroyed, Staggered } from "../combat/traits";
import { Position } from "../ecs/traits";
import { EXPLODE_DISTANCE, RUNNER, RUNNER_RADIUS, type ShooterConfig } from "../enemies/config";
import { IsHeavy } from "../enemies/traits";
import { characterStatus } from "../player/characterStatus";
import { shotObstacles } from "../shooting/obstacles";
import { FIELD_Z, TOWER_POSITION } from "../tower/config";
import { FIELD_ROOM, HEAVY_ROOM, HIDDEN_TURN, SPAWN_DISTANCE } from "./config";

const heavies = createQuery(R(Position), IsHeavy, Not(Staggered), Not(Destroyed));

const [towerX, , towerZ] = TOWER_POSITION;
const outwards = vec3.create();
const near = vec3.create();
const far = vec3.create();

/** Whether two sides are closer than a `turn`, all in radians around the tower. */
export const isNear = (side: number, other: number, turn: number) => Math.abs(deltaAngle(side, other)) < turn;

/** Whether the tower hides some of what comes from `side`, for a player close to it. */
export function isHidden(side: number, spread: number) {
  const { x, z } = characterStatus.position;
  return isNear(side, Math.atan2(towerX - x, towerZ - z), HIDDEN_TURN + spread);
}

/** Turns a `side` away from the heavy ones, so that nothing flies through them. */
export function avoidHeavies(world: World, side: number) {
  world.query(heavies).each(({ x, z }) => {
    const heavySide = Math.atan2(x - towerX, z - towerZ);
    const turn = deltaAngle(heavySide, side);
    if (isNear(heavySide, side, HEAVY_ROOM)) side = heavySide + (turn < 0 ? -HEAVY_ROOM : HEAVY_ROOM);
  });
  return side;
}

/**
 * The farthest place on `side` with a clear way to the tower, on this side of the force field. None if that is too
 * close. The next call changes it.
 */
export function findStart(side: number) {
  vec3.set(outwards, Math.sin(side), 0, Math.cos(side));
  const toField = outwards[2] > 0 ? (FIELD_Z - FIELD_ROOM - towerZ) / outwards[2] : Infinity;
  const reach = Math.min(SPAWN_DISTANCE.max, toField);
  vec3.scaleAndAdd(near, TOWER_POSITION, outwards, EXPLODE_DISTANCE);
  vec3.scaleAndAdd(far, TOWER_POSITION, outwards, reach);
  near[1] = far[1] = RUNNER.height;
  const clear = shotObstacles.current?.cast(near, far, RUNNER_RADIUS) ?? 1;
  const distance = lerp(EXPLODE_DISTANCE, reach, clear);

  if (distance >= SPAWN_DISTANCE.min) return vec3.scaleAndAdd(far, TOWER_POSITION, outwards, distance);
}

/** A place for a shooter on `side`. The next call changes it. */
export function findPlace(side: number, { distance }: ShooterConfig) {
  vec3.set(outwards, Math.sin(side), 0, Math.cos(side));
  return vec3.scaleAndAdd(far, TOWER_POSITION, outwards, random.float(Math.random, distance.min, distance.max));
}
