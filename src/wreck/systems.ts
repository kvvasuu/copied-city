import { createQuery, Not, R, Self, system, type Entity, type TraitRecord, type World } from "koota";
import { vec3 } from "math";
import { spring, spring3 } from "math/time";
import { Vector3, type Camera } from "three";
import { Armored, Destroyed } from "../combat/traits";
import { Position } from "../ecs/traits";
import { kickUpDust } from "../effects/dust";
import { IsEnemy, Landing } from "../enemies/traits";
import { characterStatus } from "../player/characterStatus";
import { shootingActions } from "../shooting/actions";
import { shotObstacles } from "../shooting/obstacles";
import { playSound } from "../sound/sounds";
import { useCameraStore } from "../stores/cameraStore";
import { IsLocked, Lockable } from "../targeting/traits";
import { Time } from "../time/traits";
import { TOWER_POSITION } from "../tower/config";
import { isTowerLost } from "../tower/values";
import { Wave } from "../waves/traits";
import { isWaveOver } from "../waves/values";
import { wreckActions } from "./actions";
import {
  FOLLOW_TIME,
  HIGH_SPOT,
  LYING_HEIGHT,
  RISE_HEIGHT,
  ROOM,
  SEARCH_INTERVAL,
  SERIES,
  SERIES_INTERVAL,
  SHOT_INTERVAL,
  SLEEP_TIME,
  SPOT,
  TURN_TIME,
  WAKE_TIME,
} from "./config";
import { Awake, Wreck } from "./traits";

/** How high over the ground it kicks up dust as it falls, in meters. */
const DUST_HEIGHT = 0.1;

const tower = new Vector3(...TOWER_POSITION);
/** Where the player looks. In a cutscene still the way from before it. */
const ahead = new Vector3(0, 0, 1);
const way = new Vector3();
const from = vec3.create();
const goal = vec3.create();

/** Shots bounce off armor, and nothing hits what is still coming down. */
const targets = createQuery(R(Position, Lockable), IsEnemy, Not(Armored), Not(Landing), Not(Destroyed), Self);

/** What the player has locked on, or else the nearest one to the tower, if it is in sight from `origin`. */
function findTarget(world: World, origin: Vector3): Entity | undefined {
  let best: Entity | undefined;
  let bestDistance = Infinity;
  origin.toArray(from);
  world.query(targets).each((position, { height }, entity) => {
    const distance = entity.has(IsLocked) ? 0 : position.distanceToSquared(tower);
    if (distance >= bestDistance) return;
    vec3.set(goal, position.x, position.y + height / 2, position.z);
    if ((shotObstacles.current?.cast(from, goal, 0) ?? 1) < 1) return;
    best = entity;
    bestDistance = distance;
  });
  return best;
}

/** Fires one more shot of the series, or looks for a target again a bit later. */
function shoot(world: World, awake: TraitRecord<typeof Awake>, position: Vector3) {
  const { elapsed } = world.get(Time)!;
  awake.target = findTarget(world, position);
  if (!awake.target) {
    awake.left = SERIES;
    awake.firesAt = elapsed + SEARCH_INTERVAL;
    return;
  }
  shootingActions(world).fireAt(position, awake.target);
  awake.left--;
  awake.firesAt = elapsed + (awake.left > 0 ? SHOT_INTERVAL : SERIES_INTERVAL);
  if (awake.left === 0) awake.left = SERIES;
}

/** Sets `goal` to a place next to the player, and returns how much of the way there is free. */
function findSpot([right, up, forward]: typeof SPOT) {
  characterStatus.renderPosition.toArray(from);
  vec3.set(goal, forward * ahead.x - right * ahead.z, up, forward * ahead.z + right * ahead.x);
  vec3.add(goal, goal, from);
  return shotObstacles.current?.cast(from, goal, ROOM) ?? 1;
}

const isOver = (world: World, lastWave: number) => {
  const { number } = world.get(Wave)!;
  return number > lastWave || (number === lastWave && isWaveOver(world)) || isTowerLost(world);
};

/** Lets the woken wreck fly next to the player and shoot, until its last wave is over. Then it falls down. */
export const moveWreck = system((world, camera: Camera) => {
  const entity = world.queryFirst(Wreck);
  if (!entity) return;
  const { delta, elapsed } = world.get(Time)!;
  const { motion, heading, power, ground } = entity.get(Wreck)!;
  const position = entity.get(Position)!;
  const awake = entity.get(Awake);

  if (!useCameraStore.getState().cinematicMode) camera.getWorldDirection(ahead).setY(0).normalize();

  if (!awake) {
    const floor = ground + LYING_HEIGHT;
    const dusty = floor + DUST_HEIGHT;
    spring3.damp(motion, vec3.set(goal, position.x, floor, position.z), SLEEP_TIME, delta);
    if (position.y > dusty && motion.value[1] <= dusty) {
      kickUpDust(position, { x: position.x, y: position.y + 1, z: position.z }, 1.2);
      playSound("bump", position);
    }
  } else {
    if (elapsed >= awake.firesAt && power.value > 0.9) shoot(world, awake, position);
    // First straight up, with the dust still on it
    if (power.value < 0.6) vec3.set(goal, position.x, ground + LYING_HEIGHT + RISE_HEIGHT, position.z);
    else if (findSpot(SPOT) < 1) findSpot(HIGH_SPOT);
    spring3.damp(motion, goal, FOLLOW_TIME, delta);
    const { target } = awake;
    if (target?.isAlive() && !target.has(Destroyed)) way.subVectors(target.get(Position)!, position);
    else way.copy(ahead);
    spring.dampAngle(heading, Math.atan2(way.x, way.z), TURN_TIME, delta);
  }

  spring.damp(power, awake ? 1 : 0, awake ? WAKE_TIME : SLEEP_TIME, delta);
  position.fromArray(motion.value);
  if (awake && isOver(world, awake.lastWave)) wreckActions(world).sleep(entity);
});
