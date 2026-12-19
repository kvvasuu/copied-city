import { createQuery, Global, Not, Or, R, Self, system } from "koota";
import { lerp, remapClamp, smoothstep } from "math";
import { easing } from "math/time";
import { combatActions } from "../combat/actions";
import { Destroyed, Shards, Staggered } from "../combat/traits";
import { Position, Velocity } from "../ecs/traits";
import { characterStatus, distanceToPlayer } from "../player/characterStatus";
import { Time } from "../time/traits";
import { getTower, isTowerLost } from "../tower/values";
import { enemyActions } from "./actions";
import {
  EXPLODE_DISTANCE,
  FALL_SPEED,
  FALL_TIME,
  HEAVY,
  HEAVY_TOUCH_DISTANCE,
  REST_TIME,
  RISE_TIME,
  RUNNER,
  SHOT_SPEED,
  STUCK_DEPTH,
  TOUCH_DISTANCE,
} from "./config";
import { damages, enemyShots } from "./shots";
import { IsDrone, IsHeavy, IsRunner, Landing, Shooter } from "./traits";

const falling = createQuery(Position, Shards, R(Landing, Global(Time)), Or(IsRunner, IsHeavy), Not(Destroyed), Self);

/** Runners and heavy ones fall straight down and get stuck in the ground with their front. Then they rise. */
export const landOnGround = system((world) => {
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
});

/** How far up a drone comes from, in meters. */
const SKY = FALL_SPEED * FALL_TIME;

const arriving = createQuery(Position, R(Landing, Global(Time)), IsDrone, Not(Destroyed), Self);

/** Drones come down fast and slow down over their place. They start to shoot a moment after that. */
export const landDrones = system((world) => {
  world.query(arriving).each((position, { at }, { elapsed }, drone) => {
    position.y = lerp(SKY, 0, easing.cubicOut(remapClamp(elapsed, at - FALL_TIME, at, 0, 1)));
    if (elapsed > at + REST_TIME) enemyActions(world).arm(drone);
  });
});

const flying = createQuery(R(Position, Velocity, Global(Time)), IsRunner, Not(Landing), Not(Destroyed), Self);

/** Runners that get to the tower blow up there. */
export const moveRunners = system((world) => {
  const towerPosition = getTower(world).get(Position)!;
  world.query(flying).each((position, velocity, { delta }, runner) => {
    position.addScaledVector(velocity, delta);
    if (position.distanceToSquared(towerPosition) < EXPLODE_DISTANCE ** 2) enemyActions(world).hitTower(runner);
  });
});

const armed = createQuery(R(Shards, Shooter, Global(Time)), Not(Landing), Not(Staggered), Not(Destroyed), Self);

export const fireShooters = system((world) => {
  if (isTowerLost(world)) return;
  world.query(armed).each(({ firesAt }, _, { elapsed }, shooter) => {
    if (elapsed >= firesAt) enemyActions(world).fire(shooter);
  });
});

/** Takes life from the tower for each shot that got there since the last frame. */
export const landEnemyShots = system((world) => {
  const { delta, elapsed } = world.get(Time)!;
  const { count, starts, ways } = enemyShots;
  for (let shot = 0; shot < count; shot++) {
    const since = elapsed - starts.getW(shot) - ways.getW(shot) / SHOT_SPEED;
    if (since >= 0 && since < delta) enemyActions(world).landShot(damages[shot]);
  }
});

const runners = createQuery(R(Position), IsRunner, Not(Destroyed), Self);
const heavies = createQuery(R(Position), IsHeavy, Not(Staggered), Not(Destroyed));

/**
 * Runners that touch the player blow up there, also the ones that fall or rest. The tower loses nothing then. Off heavy
 * ones the player only bounces.
 */
export const touchPlayer = system((world) => {
  if (characterStatus.dashing) return;

  world.query(runners).each((position, runner) => {
    if (distanceToPlayer(position, RUNNER.height) < TOUCH_DISTANCE) combatActions(world).explode(runner);
  });
  world.query(heavies).each((position) => {
    if (distanceToPlayer(position, HEAVY.height) < HEAVY_TOUCH_DISTANCE) combatActions(world).bouncePlayer(position);
  });
});
