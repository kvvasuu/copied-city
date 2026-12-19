import { createQuery, Global, Not, R, Self, type World } from "koota";
import { deltaAngle, lerp, remapClamp, smoothstep, vec3 } from "math";
import { random } from "math/random";
import { easing } from "math/time";
import { combatActions } from "../combat/actions";
import { Destroyed, DropChance, IsTower, Shards } from "../combat/traits";
import { isTowerLost } from "../combat/values";
import { characterStatus, distanceToPlayer } from "../components/player/characterStatus";
import { shotObstacles } from "../components/shooting/shooting";
import { Position, Velocity } from "../ecs/traits";
import { itemActions } from "../items/actions";
import { Time } from "../time/traits";
import { victoryActions } from "../victory/actions";
import { LAST_WAVE } from "../victory/config";
import { Victory } from "../victory/traits";
import { enemyActions } from "./actions";
import {
  DRONE_DISTANCE,
  DRONE_SHOT_SPEED,
  EXPLODE_DISTANCE,
  FALL_SPEED,
  FALL_TIME,
  GROUP_SIZE,
  GROUP_SPREAD,
  MIN_TURN,
  REST_TIME,
  RISE_TIME,
  RUNNER_HEIGHT,
  RUNNER_RADIUS,
  RUNNER_TILT,
  SPAWN_DISTANCE,
  SPAWN_INTERVAL,
  STUCK_DEPTH,
  TOUCH_DISTANCE,
  getGroupInterval,
} from "./config";
import { COUNT, starts, ways } from "./droneShots";
import { IsDrone, IsEnemy, IsRunner, Landing, Wave } from "./traits";

const landing = createQuery(Position, Shards, R(Landing, Global(Time)), IsRunner, Not(Destroyed), Self);
const arriving = createQuery(Position, R(Landing, Global(Time)), IsDrone, Not(Destroyed), Self);
const armed = createQuery(R(Shards, Global(Time)), IsDrone, Not(Landing), Not(Destroyed), Self);
const flying = createQuery(R(Position, Velocity, Global(Time)), IsRunner, Not(Landing), Not(Destroyed), Self);
const touchable = createQuery(R(Position), IsRunner, Not(Destroyed), Self);
const alive = createQuery(IsEnemy, Not(Destroyed));

const tower = vec3.create();
const outwards = vec3.create();
const near = vec3.create();
const far = vec3.create();
const start = vec3.create();

const isNear = (side: number, other: number) => Math.abs(deltaAngle(side, other)) < MIN_TURN;

/** Whether the tower hides what comes from `side`, for a player close to it. */
function isHidden(side: number) {
  const { x, z } = characterStatus.position;
  return isNear(side, Math.atan2(tower[0] - x, tower[2] - z));
}

/** Sets `start` to the farthest place on `side` with a clear way to the tower. Fails if that is too close. */
function findStart(side: number) {
  vec3.set(outwards, Math.sin(side), 0, Math.cos(side));
  vec3.scaleAndAdd(near, tower, outwards, EXPLODE_DISTANCE);
  vec3.scaleAndAdd(far, tower, outwards, SPAWN_DISTANCE.max);
  near[1] = far[1] = RUNNER_HEIGHT;
  const clear = shotObstacles.current?.cast(near, far, RUNNER_RADIUS) ?? 1;
  const distance = lerp(EXPLODE_DISTANCE, SPAWN_DISTANCE.max, clear);

  vec3.scaleAndAdd(start, tower, outwards, distance);
  return distance >= SPAWN_DISTANCE.min;
}

export function spawnEnemies(world: World) {
  const { elapsed } = world.get(Time)!;
  const wave = world.get(Wave)!;
  if (elapsed < wave.nextSpawn || isTowerLost(world)) return;
  world.queryFirst(IsTower)!.get(Position)!.toArray(tower);

  if (wave.left === 0) {
    const side = Math.random() * 2 * Math.PI;
    // Tries another one in the next frame
    if (isHidden(side) || isNear(side, wave.side)) return;
    wave.side = side;
    wave.left = GROUP_SIZE;

    // By chance, but all of them until the last group
    if (Math.random() * wave.groups < wave.drones) {
      wave.drones--;
      vec3.set(outwards, Math.sin(side), 0, Math.cos(side));
      const distance = random.float(Math.random, DRONE_DISTANCE.min, DRONE_DISTANCE.max);
      enemyActions(world).spawnDrone(vec3.scaleAndAdd(start, tower, outwards, distance));
    }
    wave.groups--;
  }

  // Each one in its own part of the side, and none where the way is blocked
  wave.left--;
  const part = (wave.left + Math.random()) / GROUP_SIZE;
  const side = wave.side + lerp(-GROUP_SPREAD, GROUP_SPREAD, part);
  if (findStart(side)) enemyActions(world).spawnRunner(start, side + Math.PI);

  if (wave.left > 0) wave.nextSpawn = elapsed + SPAWN_INTERVAL;
  else if (wave.groups > 0) wave.nextSpawn = elapsed + getGroupInterval(wave.number);
  else wave.nextSpawn = Infinity;
}

/**
 * The last enemy of a wave leaves an upgrade and no drop. The next wave waits until the player has taken it. After the last
 * wave the player has won, and it only comes if they go on.
 */
export function endWave(world: World) {
  const { number, nextSpawn, end } = world.get(Wave)!;
  if (number === 0 || nextSpawn < Infinity || isTowerLost(world)) return;

  const enemy = world.queryFirst(alive);
  if (!enemy) {
    const { stage } = world.get(Victory)!;
    if (number !== LAST_WAVE || stage === "over") itemActions(world).showUpgrade(end);
    else if (!stage) victoryActions(world).win();
    return;
  }
  end.copy(enemy.get(Position)!);
  if (enemy.has(DropChance) && world.query(alive).length === 1) enemy.remove(DropChance);
}

/** Runners fall straight down and get stuck in the ground with their front. Then they rise and turn it to the tower. */
export function landRunners(world: World) {
  world.query(landing).each((position, shards, { at }, { delta, elapsed }, enemy) => {
    const landed = elapsed - at;
    if (landed < 0) {
      position.y = -landed * FALL_SPEED - STUCK_DEPTH;
      return;
    }
    if (landed < delta) enemyActions(world).land(enemy);

    const risen = smoothstep(REST_TIME, REST_TIME + RISE_TIME, landed);
    position.y = lerp(-STUCK_DEPTH, 0, risen);
    shards.tilt = lerp(Math.PI, RUNNER_TILT, risen);
    if (risen === 1) enemyActions(world).launch(enemy);
  });
}

/** How far up a drone comes from, in meters. */
const SKY = FALL_SPEED * FALL_TIME;

/** Drones come down fast and slow down over their place. They start to shoot a moment after that. */
export function landDrones(world: World) {
  world.query(arriving).each((position, { at }, { elapsed }, drone) => {
    position.y = lerp(SKY, 0, easing.cubicOut(remapClamp(elapsed, at - FALL_TIME, at, 0, 1)));
    if (elapsed > at + REST_TIME) enemyActions(world).arm(drone);
  });
}

export function fireDrones(world: World) {
  if (isTowerLost(world)) return;
  world.query(armed).each(({ firesAt }, { elapsed }, drone) => {
    if (elapsed >= firesAt) enemyActions(world).fire(drone);
  });
}

/** Takes life from the tower for each shot of a drone that got there since the last frame. */
export function landDroneShots(world: World) {
  const { delta, elapsed } = world.get(Time)!;
  for (let shot = 0; shot < COUNT; shot++) {
    const since = elapsed - starts.getW(shot) - ways.getW(shot) / DRONE_SHOT_SPEED;
    if (since >= 0 && since < delta) enemyActions(world).landShot();
  }
}

/** Runners that get to the tower blow up there. */
export function moveRunners(world: World) {
  const towerPosition = world.queryFirst(IsTower)?.get(Position);
  if (!towerPosition) return;

  world.query(flying).each((position, velocity, { delta }, runner) => {
    position.addScaledVector(velocity, delta);
    if (position.distanceToSquared(towerPosition) < EXPLODE_DISTANCE ** 2) enemyActions(world).hitTower(runner);
  });
}

/** Runners that touch the player blow up there, also the ones that fall or rest. The tower loses nothing then. */
export function touchPlayer(world: World) {
  if (characterStatus.dashing) return;

  world.query(touchable).each((position, runner) => {
    if (distanceToPlayer(position, RUNNER_HEIGHT) < TOUCH_DISTANCE) combatActions(world).explode(runner);
  });
}
