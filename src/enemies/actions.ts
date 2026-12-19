import { createActions, type Entity } from "koota";
import { vec3, type Vec3 } from "math";
import { Vector3 } from "three";
import { combatActions } from "../combat/actions";
import { DropChance, IsTower, Shards, Sway } from "../combat/traits";
import { kickUpDust } from "../components/player/dust";
import { Position, Velocity } from "../ecs/traits";
import { Time } from "../time/traits";
import {
  BREAK_TIME,
  DRONE,
  DRONE_SWAY,
  FALL_SPEED,
  FALL_TIME,
  HEAVY,
  RUNNER,
  RUNNER_DAMAGE,
  RUNNER_SPEED,
  getDrones,
  getDropChance,
  getGroups,
  getHeavies,
  type EnemyConfig,
} from "./config";
import { clearEnemyShots, fireEnemyShot } from "./enemyShots";
import { drawFormation } from "./formations";
import { IsDrone, IsEnemy, IsHeavy, IsRunner, Landing, Shooter, Wave } from "./traits";

/** Of something with a weight of 1, in meters. */
const DUST_SIZE = 1.6;
/** Where the shots hit the light around the tower: how far from its middle, and how high. In meters. */
const SHIELD_RADIUS = 2.7;
const SHIELD_HEIGHT = 2.4;

const from = vec3.create();
const to = vec3.create();

export const enemyActions = createActions((world) => {
  /** Lets an enemy come from the sky to `position` on the ground. `heading` is the way to the tower from there. */
  const spawn = (config: EnemyConfig, position: Vec3, heading?: number) => {
    const { tilt = 0, weight = 1 } = config;
    const enemy = combatActions(world).spawnTarget({ ...config, position, heading });
    enemy.add(
      IsEnemy,
      DropChance({ value: getDropChance(world.get(Wave)!.number) }),
      Landing({ at: world.get(Time)!.elapsed + FALL_TIME, tilt, weight }),
    );
    return enemy;
  };

  /** Lets the next wave come after a break. */
  const startWave = () => {
    const wave = world.get(Wave)!;
    const number = wave.number + 1;
    const startsAt = world.get(Time)!.elapsed + BREAK_TIME;
    // Not in place, so that the title of the wave notices it
    world.set(Wave, {
      ...wave,
      number,
      groups: getGroups(number),
      drones: getDrones(number),
      heavies: getHeavies(number),
      formation: drawFormation(number),
      nextSpawn: startsAt,
      startsAt,
      left: 0,
    });
  };

  const clear = () => {
    world.query(IsEnemy).destroyAll();
    clearEnemyShots();
  };

  return {
    startWave,

    /** Takes every enemy away, and no new ones come. */
    reset: () => {
      clear();
      const wave = world.get(Wave)!;
      const nothing = { number: 0, groups: 0, drones: 0, heavies: 0, left: 0 };
      world.set(Wave, { ...wave, ...nothing, nextSpawn: Infinity, startsAt: Infinity });
    },

    /** Goes to the next wave without the rest of this one. Only for debugging. */
    skipWave: () => {
      if (world.get(Wave)!.number === 0) return;
      clear();
      startWave();
    },

    spawnRunner: (position: Vec3, heading: number) => {
      const runner = spawn(RUNNER, position, heading);
      runner.add(IsRunner);
      runner.get(Velocity)!.set(0, -FALL_SPEED, 0);
    },

    spawnHeavy: (position: Vec3, heading: number) => {
      const heavy = spawn(HEAVY, position, heading);
      heavy.add(IsHeavy, Shooter(HEAVY));
      heavy.get(Velocity)!.set(0, -FALL_SPEED, 0);
    },

    spawnDrone: (position: Vec3) => {
      spawn(DRONE, position).add(IsDrone, Shooter(DRONE));
    },

    /** Something hits the ground. */
    land: (enemy: Entity) => {
      const position = enemy.get(Position)!;
      const { x, z } = position;
      const { weight } = enemy.get(Landing)!;
      enemy.get(Velocity)!.set(0, 0, 0);
      combatActions(world).shake(position, 0.25 * weight);
      kickUpDust({ x, y: 0, z }, { x, y: 1, z }, DUST_SIZE * weight);
    },

    /** Lets a runner that has landed fly to the tower. */
    launch: (runner: Entity) => {
      const { heading } = runner.get(Shards)!;
      runner.get(Velocity)!.set(Math.sin(heading), 0, Math.cos(heading)).multiplyScalar(RUNNER_SPEED);
      runner.remove(Landing);
    },

    hitTower: (runner: Entity) => {
      combatActions(world).explode(runner);
      combatActions(world).damageTower(RUNNER_DAMAGE);
    },

    /** Lets a shooter that has landed start to shoot. Drones also fly from side to side. */
    arm: (shooter: Entity) => {
      const { elapsed } = world.get(Time)!;
      shooter.remove(Landing);
      shooter.get(Shards)!.firesAt = elapsed + shooter.get(Shooter)!.interval;
      if (!shooter.has(IsDrone)) return;

      const middle = shooter.get(Position)!.clone();
      const { x, z } = world.queryFirst(IsTower)!.get(Position)!;
      const way = new Vector3(middle.z - z, 0, x - middle.x).setLength(DRONE_SWAY);
      shooter.add(Sway({ middle, way, since: elapsed }));
    },

    /** Shoots from a shooter at the light around the tower. */
    fire: (shooter: Entity) => {
      const { elapsed } = world.get(Time)!;
      const tower = world.queryFirst(IsTower)!.get(Position)!;
      const shards = shooter.get(Shards)!;
      const config = shooter.get(Shooter)!;
      shards.firesAt = elapsed + config.interval;
      shooter.get(Position)!.toArray(from);
      vec3.set(to, from[0] - tower.x, 0, from[2] - tower.z);
      vec3.scale(to, vec3.normalize(to, to), SHIELD_RADIUS);
      vec3.set(to, to[0] + tower.x, SHIELD_HEIGHT, to[2] + tower.z);
      from[1] += shards.height;
      fireEnemyShot(from, to, elapsed, config);
    },

    /** A shot of an enemy gets to the tower. */
    landShot: (damage: number) => {
      // As hard as a runner that takes as much
      combatActions(world).shake(world.queryFirst(IsTower)!.get(Position)!, damage / RUNNER_DAMAGE);
      combatActions(world).damageTower(damage);
    },
  };
});
