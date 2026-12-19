import { createAdded, createQuery, Global, Not, R, Self, system } from "koota";
import { remapClamp } from "math";
import { spring } from "math/time";
import { Armored, Destroyed, Health, Shards, Staggered } from "../combat/traits";
import { Position, Velocity } from "../ecs/traits";
import { enemyActions } from "../enemies/actions";
import { Landing } from "../enemies/traits";
import { Time } from "../time/traits";
import { TOWER_POSITION } from "../tower/config";
import { isTowerLost } from "../tower/values";
import { waveActions } from "../waves/actions";
import { bossActions } from "./actions";
import { CIRCLE_RADIUS, DROP_HEIGHT, INTRO, ROUNDS, TURN_TIME, WAY_SPEED } from "./config";
import { Boss } from "./traits";
import { way, WAY_LENGTH } from "./way";

const [towerX, , towerZ] = TOWER_POSITION;

const landing = createQuery(Position, R(Boss, Landing, Global(Time)), Not(Destroyed), Self);

/** Falls behind the force field, and stands there until the camera has shown it. */
export const landBoss = system((world) => {
  world.query(landing).each((position, { startsAt }, { at }, { delta, elapsed }, entity) => {
    const fallen = remapClamp(elapsed, at - INTRO.fall, at, 0, 1);
    // Faster and faster, but not from a standstill
    position.y = DROP_HEIGHT * (1 - (fallen + fallen ** 2) / 2);
    if (elapsed >= at && elapsed - delta < at) bossActions(world).land(entity);
    if (elapsed >= startsAt) enemyActions(world).arm(entity);
  });
});

const driving = createQuery(Boss, Shards, Position, R(Velocity, Global(Time)), Not(Landing), Not(Destroyed), Self);

/** Goes to the tower and then around it, also backwards. It stands still while its armor is open. */
export const moveBoss = system((world) => {
  world.query(driving).each((boss, shards, position, velocity, { delta }, entity) => {
    const isThere = boss.driven >= WAY_LENGTH;
    const speed = isThere ? boss.turn * ROUNDS[boss.round].speed : WAY_SPEED;
    spring.damp(boss.speed, entity.has(Armored) ? speed : 0, TURN_TIME, delta);
    const distance = boss.speed.value * delta;

    if (isThere) {
      boss.side -= distance / CIRCLE_RADIUS;
      position.x = towerX + Math.sin(boss.side) * CIRCLE_RADIUS;
      position.z = towerZ + Math.cos(boss.side) * CIRCLE_RADIUS;
      shards.heading = boss.side - Math.PI / 2;
    } else {
      const { x, z } = position;
      boss.driven += distance;
      way.getPointAt(Math.min(boss.driven / WAY_LENGTH, 1), position);
      if (distance > 1e-3) shards.heading = Math.atan2(position.x - x, position.z - z);
    }
    velocity.set(Math.sin(shards.heading), 0, Math.cos(shards.heading)).multiplyScalar(boss.speed.value);
  });
});

const open = createQuery(R(Boss, Health), Not(Armored), Not(Destroyed), Self);

/** Closes its armor after a while, or at once when it has lost what it can in this round. */
export const closeBossArmor = system((world) => {
  world.query(open).each(({ round }, { value, max }, entity) => {
    const isOver = value <= max * (1 - (round + 1) / ROUNDS.length);
    if (isOver || !entity.has(Staggered)) bossActions(world).closeArmor(entity, isOver);
  });
});

const calling = createQuery(Boss, R(Global(Time), Armored), Not(Landing), Not(Destroyed));

/** Lets it call a group of runners from time to time, once it's on its circle and not while its armor is open. */
export const callRunners = system((world) => {
  world.query(calling).each((boss, { elapsed }) => {
    if (elapsed < boss.callsAt || boss.driven < WAY_LENGTH) return;
    boss.callsAt = elapsed + ROUNDS[boss.round].callInterval;
    waveActions(world).callGroup();
  });
});

const Added = createAdded();
const fallen = createQuery(Boss, Added(Destroyed));

/** Blows it up once it has lost the last of its life. Not when it goes down with the tower. */
export const endBoss = system((world) => {
  for (const boss of world.query(fallen)) {
    if (!isTowerLost(world)) bossActions(world).fall(boss);
  }
});
