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
  DRONE_DAMAGE,
  DRONE_HEALTH,
  DRONE_HEIGHT,
  DRONE_HIT_RADIUS,
  DRONE_INTERVAL,
  DRONE_SHAPE,
  DRONE_SWAY,
  FALL_SPEED,
  FALL_TIME,
  RUNNER_DAMAGE,
  RUNNER_DROP_CHANCE,
  RUNNER_HEALTH,
  RUNNER_HEIGHT,
  RUNNER_HIT_RADIUS,
  RUNNER_SHAPE,
  RUNNER_SPEED,
  getDrones,
  getGroups,
} from "./config";
import { clearDroneShots, fireDroneShot } from "./droneShots";
import { IsDrone, IsEnemy, IsRunner, Landing, Wave } from "./traits";

/** In meters. */
const DUST_SIZE = 1.6;
/** Where the shots hit the light around the tower: how far from its middle, and how high. In meters. */
const SHIELD_RADIUS = 2.7;
const SHIELD_HEIGHT = 2.4;

const from = vec3.create();
const to = vec3.create();

export const enemyActions = createActions((world) => ({
  /** Lets the next wave come after a break. */
  startWave: () => {
    const wave = world.get(Wave)!;
    const number = wave.number + 1;
    const startsAt = world.get(Time)!.elapsed + BREAK_TIME;
    // Not in place, so that the title of the wave notices it
    const groups = getGroups(number);
    const drones = getDrones(number);
    world.set(Wave, { ...wave, number, groups, drones, nextSpawn: startsAt, startsAt });
  },

  /** Takes every enemy away, and no new ones come. */
  reset: () => {
    world.query(IsEnemy).destroyAll();
    clearDroneShots();
    const wave = world.get(Wave)!;
    world.set(Wave, { ...wave, number: 0, groups: 0, drones: 0, nextSpawn: Infinity, startsAt: Infinity, left: 0 });
  },

  /** Lets a runner fall to `position` on the ground. `heading` is the way to the tower from there. */
  spawnRunner: (position: Vec3, heading: number) => {
    const runner = combatActions(world).spawnTarget({
      position,
      height: RUNNER_HEIGHT,
      shape: RUNNER_SHAPE,
      heading,
      tilt: Math.PI,
      health: RUNNER_HEALTH,
      hitRadius: RUNNER_HIT_RADIUS,
    });
    runner.add(
      IsEnemy,
      IsRunner,
      DropChance({ value: RUNNER_DROP_CHANCE }),
      Landing({ at: world.get(Time)!.elapsed + FALL_TIME }),
    );
    runner.get(Velocity)!.set(0, -FALL_SPEED, 0);
  },

  land: (runner: Entity) => {
    const position = runner.get(Position)!;
    const { x, z } = position;
    runner.get(Velocity)!.set(0, 0, 0);
    combatActions(world).shake(position, 0.25);
    kickUpDust({ x, y: 0, z }, { x, y: 1, z }, DUST_SIZE);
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

  /** Lets a drone come down over `position` on the ground. */
  spawnDrone: (position: Vec3) => {
    const drone = combatActions(world).spawnTarget({
      position,
      height: DRONE_HEIGHT,
      shape: DRONE_SHAPE,
      health: DRONE_HEALTH,
      hitRadius: DRONE_HIT_RADIUS,
    });
    drone.add(
      IsEnemy,
      IsDrone,
      DropChance({ value: RUNNER_DROP_CHANCE }),
      Landing({ at: world.get(Time)!.elapsed + FALL_TIME }),
    );
  },

  /** Lets a drone that has come down fly from side to side, and shoot. */
  arm: (drone: Entity) => {
    const { elapsed } = world.get(Time)!;
    const middle = drone.get(Position)!.clone();
    const { x, z } = world.queryFirst(IsTower)!.get(Position)!;
    const way = new Vector3(middle.z - z, 0, x - middle.x).setLength(DRONE_SWAY);
    drone.remove(Landing);
    drone.add(Sway({ middle, way, since: elapsed }));
    drone.get(Shards)!.firesAt = elapsed + DRONE_INTERVAL;
  },

  /** Shoots from a drone at the light around the tower. */
  fire: (drone: Entity) => {
    const { elapsed } = world.get(Time)!;
    const tower = world.queryFirst(IsTower)!.get(Position)!;
    drone.get(Shards)!.firesAt = elapsed + DRONE_INTERVAL;
    drone.get(Position)!.toArray(from);
    vec3.set(to, from[0] - tower.x, 0, from[2] - tower.z);
    vec3.scale(to, vec3.normalize(to, to), SHIELD_RADIUS);
    vec3.set(to, to[0] + tower.x, SHIELD_HEIGHT, to[2] + tower.z);
    from[1] += DRONE_HEIGHT;
    fireDroneShot(from, to, elapsed);
  },

  /** A shot of a drone gets to the tower. */
  landShot: () => {
    combatActions(world).shake(world.queryFirst(IsTower)!.get(Position)!, 0.5);
    combatActions(world).damageTower(DRONE_DAMAGE);
  },
}));
