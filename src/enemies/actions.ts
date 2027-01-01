import { createActions, Not, type Entity } from "koota";
import { vec3, type Vec3 } from "math";
import { Vector3 } from "three";
import { combatActions } from "../combat/actions";
import { Destroyed, DropChance, Shards, Sway } from "../combat/traits";
import { Position, Velocity } from "../ecs/traits";
import { kickUpDust } from "../effects/dust";
import { addShot, clearShots } from "../shooting/shots";
import { playSound } from "../sound/sounds";
import { Time } from "../time/traits";
import { towerActions } from "../tower/actions";
import { TOWER_POSITION } from "../tower/config";
import { getTower } from "../tower/values";
import { getDropChance, getStrength } from "../waves/config";
import { Wave } from "../waves/traits";
import {
  DRONE,
  DRONE_SWAY,
  FALL_SPEED,
  FALL_TIME,
  HEAVY,
  RUNNER,
  RUNNER_DAMAGE,
  RUNNER_SPEED,
  SERIES_INTERVAL,
  type EnemyConfig,
} from "./config";
import { damages, enemyShots, sizes } from "./shots";
import { IsDrone, IsEnemy, IsHeavy, IsRunner, Landing, Shooter } from "./traits";

/** Of something with a weight of 1, in meters. */
const DUST_SIZE = 1.6;
/** Where the shots hit the light around the tower: how far from its middle, and how high. In meters. */
const SHIELD_RADIUS = 2.7;
const SHIELD_HEIGHT = 2.4;

const [towerX, , towerZ] = TOWER_POSITION;
const from = vec3.create();
const to = vec3.create();
const direction = vec3.create();

export const enemyActions = createActions((world) => {
  /** Lets an enemy come from the sky to `position` on the ground. `heading` is the way to the tower from there. */
  const spawn = (config: EnemyConfig, position: Vec3, heading?: number) => {
    const { tilt = 0, weight = 1 } = config;
    const { number } = world.get(Wave)!;
    const health = config.health * getStrength(number);
    const enemy = combatActions(world).spawnTarget({ ...config, health, position, heading });
    enemy.add(
      IsEnemy,
      DropChance({ value: getDropChance(number) }),
      Landing({ at: world.get(Time)!.elapsed + FALL_TIME, tilt, weight }),
    );
    return enemy;
  };

  return {
    spawn,

    spawnRunner: (position: Vec3, heading: number) => {
      const runner = spawn(RUNNER, position, heading);
      runner.add(IsRunner);
      runner.get(Velocity)!.set(0, -FALL_SPEED, 0);
    },

    spawnHeavy: (position: Vec3, heading: number) => {
      const heavy = spawn(HEAVY, position, heading);
      heavy.add(IsHeavy, Shooter({ gun: HEAVY, left: HEAVY.series }));
      heavy.get(Velocity)!.set(0, -FALL_SPEED, 0);
    },

    spawnDrone: (position: Vec3) => {
      spawn(DRONE, position).add(IsDrone, Shooter({ gun: DRONE, left: DRONE.series }));
    },

    /** Takes every enemy away, and what they have shot. */
    clear: () => {
      world.query(IsEnemy).destroy("all");
      clearShots(enemyShots);
    },

    /** Lets every enemy fall apart, with the pieces flying away from a point. */
    sweep: (from: Vector3, speed: number) => {
      for (const enemy of world.query(IsEnemy, Not(Destroyed))) {
        combatActions(world).destroy(enemy);
        enemy.get(Velocity)!.subVectors(enemy.get(Position)!, from).setY(0).setLength(speed);
      }
    },

    /** Something hits the ground. */
    land: (enemy: Entity) => {
      const position = enemy.get(Position)!;
      const { x, z } = position;
      const { weight } = enemy.get(Landing)!;
      enemy.get(Velocity)!.set(0, 0, 0);
      playSound("land", position, 1, 1 / Math.sqrt(weight));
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
      towerActions(world).damage(RUNNER_DAMAGE);
    },

    /** Lets a shooter that has landed start to shoot. Drones also fly from side to side. */
    arm: (shooter: Entity) => {
      const { elapsed } = world.get(Time)!;
      shooter.remove(Landing);
      shooter.get(Shards)!.firesAt = elapsed + shooter.get(Shooter)!.gun.interval;
      if (!shooter.has(IsDrone)) return;

      const middle = shooter.get(Position)!.clone();
      const way = new Vector3(middle.z - towerZ, 0, towerX - middle.x).setLength(DRONE_SWAY);
      shooter.add(Sway({ middle, way, since: elapsed }));
    },

    /** Shoots from an enemy at the light around the tower. */
    fire: (enemy: Entity) => {
      const { elapsed } = world.get(Time)!;
      const shooter = enemy.get(Shooter)!;
      const { interval, series, shotDamage, shotSize, shotSound } = shooter.gun;
      const shards = enemy.get(Shards)!;
      shooter.left--;
      shards.firesAt = elapsed + (shooter.left > 0 ? SERIES_INTERVAL : interval);
      if (shooter.left === 0) shooter.left = series;

      enemy.get(Position)!.toArray(from);
      vec3.set(to, from[0] - towerX, 0, from[2] - towerZ);
      vec3.scale(to, vec3.normalize(to, to), SHIELD_RADIUS);
      vec3.set(to, to[0] + towerX, SHIELD_HEIGHT, to[2] + towerZ);
      from[1] += shards.height;

      vec3.normalize(direction, vec3.subtract(direction, to, from));
      const shot = addShot(enemyShots, from, direction, vec3.distance(from, to), elapsed);
      damages[shot] = shotDamage;
      playSound(shotSound, enemy.get(Position)!);
      sizes.setX(shot, shotSize);
      sizes.needsUpdate = true;
    },

    /** A shot of an enemy gets to the tower. */
    landShot: (damage: number) => {
      // As hard as a runner that takes as much
      combatActions(world).shake(getTower(world).get(Position)!, damage / RUNNER_DAMAGE);
      towerActions(world).damage(damage);
    },
  };
});
