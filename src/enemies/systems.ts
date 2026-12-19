import { createQuery, Global, Not, R, Self, type World } from "koota";
import { deltaAngle, lerp, remapClamp, smoothstep, vec3 } from "math";
import { random } from "math/random";
import { easing } from "math/time";
import { combatActions } from "../combat/actions";
import { Destroyed, DropChance, IsTower, Shards, Staggered } from "../combat/traits";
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
  DRONE,
  EXPLODE_DISTANCE,
  FALL_SPEED,
  FALL_TIME,
  HEAVY,
  HEAVY_ROOM,
  HEAVY_TOUCH_DISTANCE,
  HEAVY_TURN,
  HIDDEN_TURN,
  MIN_TURN,
  REST_TIME,
  RISE_TIME,
  RUNNER,
  RUNNER_RADIUS,
  SHOT_SPEED,
  SPAWN_DISTANCE,
  STUCK_DEPTH,
  TOUCH_DISTANCE,
  drawPause,
  type ShooterConfig,
} from "./config";
import { COUNT, damages, starts, ways } from "./enemyShots";
import { drawFormation } from "./formations";
import { IsDrone, IsEnemy, IsHeavy, IsRunner, Landing, Shooter, Wave } from "./traits";

const falling = createQuery(Position, Shards, R(Landing, Global(Time)), Not(IsDrone), Not(Destroyed), Self);
const arriving = createQuery(Position, R(Landing, Global(Time)), IsDrone, Not(Destroyed), Self);
const armed = createQuery(R(Shards, Shooter, Global(Time)), Not(Landing), Not(Staggered), Not(Destroyed), Self);
const flying = createQuery(R(Position, Velocity, Global(Time)), IsRunner, Not(Landing), Not(Destroyed), Self);
const runners = createQuery(R(Position), IsRunner, Not(Destroyed), Self);
const heavies = createQuery(R(Position), IsHeavy, Not(Staggered), Not(Destroyed));
const alive = createQuery(IsEnemy, Not(Destroyed));

const tower = vec3.create();
const outwards = vec3.create();
const near = vec3.create();
const far = vec3.create();
const start = vec3.create();

const isNear = (side: number, other: number, turn: number) => Math.abs(deltaAngle(side, other)) < turn;

/** Whether the tower hides some of what comes from `side`, for a player close to it. */
function isHidden(side: number, spread: number) {
  const { x, z } = characterStatus.position;
  return isNear(side, Math.atan2(tower[0] - x, tower[2] - z), HIDDEN_TURN + spread);
}

/** Turns a `side` away from the heavy ones, so that nothing flies through them. */
function avoidHeavies(world: World, side: number) {
  world.query(heavies).each(({ x, z }) => {
    const heavySide = Math.atan2(x - tower[0], z - tower[2]);
    const turn = deltaAngle(heavySide, side);
    if (isNear(heavySide, side, HEAVY_ROOM)) side = heavySide + (turn < 0 ? -HEAVY_ROOM : HEAVY_ROOM);
  });
  return side;
}

/** Sets `start` to the farthest place on `side` with a clear way to the tower. Fails if that is too close. */
function findStart(side: number) {
  vec3.set(outwards, Math.sin(side), 0, Math.cos(side));
  vec3.scaleAndAdd(near, tower, outwards, EXPLODE_DISTANCE);
  vec3.scaleAndAdd(far, tower, outwards, SPAWN_DISTANCE.max);
  near[1] = far[1] = RUNNER.height;
  const clear = shotObstacles.current?.cast(near, far, RUNNER_RADIUS) ?? 1;
  const distance = lerp(EXPLODE_DISTANCE, SPAWN_DISTANCE.max, clear);

  vec3.scaleAndAdd(start, tower, outwards, distance);
  return distance >= SPAWN_DISTANCE.min;
}

/** Sets `start` to a place for a shooter on `side`. */
function findPlace(side: number, { distance }: ShooterConfig) {
  vec3.set(outwards, Math.sin(side), 0, Math.cos(side));
  vec3.scaleAndAdd(start, tower, outwards, random.float(Math.random, distance.min, distance.max));
}

/** Whether one of the `count` still to come is in the next of the `groups`. By chance, but all until the last one. */
const isNext = (count: number, groups: number) => Math.random() * groups < count;

export function spawnEnemies(world: World) {
  const { elapsed } = world.get(Time)!;
  const wave = world.get(Wave)!;
  if (elapsed < wave.nextSpawn || isTowerLost(world)) return;
  world.queryFirst(IsTower)!.get(Position)!.toArray(tower);

  const { count, interval, spread, place } = wave.formation;

  if (wave.left === 0) {
    const side = Math.random() * 2 * Math.PI;
    // Tries another one in the next frame. Wide groups have to come from the side of the player, also twice in a row
    if (isHidden(side, spread) || (spread < MIN_TURN && isNear(side, wave.side, MIN_TURN))) return;
    wave.side = side;
    wave.turn = random.sign(Math.random);
    wave.left = count;

    if (isNext(wave.heavies, wave.groups)) {
      wave.heavies--;
      const heavySide = avoidHeavies(world, side + random.sign(Math.random) * HEAVY_TURN);
      findPlace(heavySide, HEAVY);
      enemyActions(world).spawnHeavy(start, heavySide + Math.PI);
    }
    if (isNext(wave.drones, wave.groups)) {
      wave.drones--;
      findPlace(side, DRONE);
      enemyActions(world).spawnDrone(start);
    }
    wave.groups--;
  }

  // None where the way is blocked
  const side = avoidHeavies(world, wave.side + wave.turn * spread * place(count - wave.left, count));
  if (findStart(side)) enemyActions(world).spawnRunner(start, side + Math.PI);

  wave.left--;
  if (wave.left > 0) {
    wave.nextSpawn = elapsed + interval;
    return;
  }
  wave.formation = drawFormation(wave.number, wave.formation);
  wave.nextSpawn = wave.groups > 0 ? elapsed + drawPause(wave.number) : Infinity;
}

/**
 * The last enemy of a wave leaves an upgrade and no drop. The tower recovers then, also from shots still in the air.
 * The next wave waits until the player has taken the upgrade. After the last wave the player has won, and it only comes
 * if they go on.
 */
export function endWave(world: World) {
  const { number, nextSpawn, end } = world.get(Wave)!;
  if (number === 0 || nextSpawn < Infinity || isTowerLost(world)) return;

  const enemy = world.queryFirst(alive);
  if (!enemy) {
    combatActions(world).restoreTower();
    const { stage } = world.get(Victory)!;
    if (number !== LAST_WAVE || stage === "over") itemActions(world).showUpgrade(end);
    else if (!stage) victoryActions(world).win();
    return;
  }
  end.copy(enemy.get(Position)!);
  if (enemy.has(DropChance) && world.query(alive).length === 1) enemy.remove(DropChance);
}

/** Runners and heavy ones fall straight down and get stuck in the ground with their front. Then they rise. */
export function landOnGround(world: World) {
  world.query(falling).each((position, shards, { at, tilt, weight }, { delta, elapsed }, enemy) => {
    const landed = elapsed - at;
    const risen = smoothstep(REST_TIME, REST_TIME + RISE_TIME * weight, landed);
    position.y = Math.max(-landed, 0) * FALL_SPEED + lerp(-STUCK_DEPTH, 0, risen);
    shards.tilt = lerp(Math.PI, tilt, risen);

    if (landed >= 0 && landed < delta) enemyActions(world).land(enemy);
    if (risen < 1) return;
    if (enemy.has(IsRunner)) enemyActions(world).launch(enemy);
    else enemyActions(world).arm(enemy);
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

export function fireShooters(world: World) {
  if (isTowerLost(world)) return;
  world.query(armed).each(({ firesAt }, _, { elapsed }, shooter) => {
    if (elapsed >= firesAt) enemyActions(world).fire(shooter);
  });
}

/** Takes life from the tower for each shot that got there since the last frame. */
export function landEnemyShots(world: World) {
  const { delta, elapsed } = world.get(Time)!;
  for (let shot = 0; shot < COUNT; shot++) {
    const since = elapsed - starts.getW(shot) - ways.getW(shot) / SHOT_SPEED;
    if (since >= 0 && since < delta) enemyActions(world).landShot(damages[shot]);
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

/**
 * Runners that touch the player blow up there, also the ones that fall or rest. The tower loses nothing then. Off heavy
 * ones the player only bounces.
 */
export function touchPlayer(world: World) {
  if (characterStatus.dashing) return;

  world.query(runners).each((position, runner) => {
    if (distanceToPlayer(position, RUNNER.height) < TOUCH_DISTANCE) combatActions(world).explode(runner);
  });
  world.query(heavies).each((position) => {
    if (distanceToPlayer(position, HEAVY.height) < HEAVY_TOUCH_DISTANCE) combatActions(world).bouncePlayer(position);
  });
}
