import { createActions, type Entity } from "koota";
import type { Vec3 } from "math";
import { combatActions } from "../combat/actions";
import { DropChance, Shards } from "../combat/traits";
import { kickUpDust } from "../components/player/dust";
import { Position, Velocity } from "../ecs/traits";
import { Time } from "../time/traits";
import {
  FALL_SPEED,
  FALL_TIME,
  RUNNER_DAMAGE,
  RUNNER_DROP_CHANCE,
  RUNNER_HEALTH,
  RUNNER_HEIGHT,
  RUNNER_HIT_RADIUS,
  RUNNER_SHAPE,
  RUNNER_SPEED,
  SPAWN_INTERVAL,
  getGroups,
} from "./config";
import { IsRunner, Landing, Wave } from "./traits";

/** In meters. */
const DUST_SIZE = 1.6;

export const enemyActions = createActions((world) => ({
  /** Lets the next wave come in `delay` seconds. */
  startWave: (delay = SPAWN_INTERVAL) => {
    const wave = world.get(Wave)!;
    wave.number++;
    wave.groups = getGroups(wave.number);
    wave.nextSpawn = world.get(Time)!.elapsed + delay;
  },

  /** Takes every enemy away, and no new ones come. */
  reset: () => {
    world.query(IsRunner).destroyAll();
    Object.assign(world.get(Wave)!, { number: 0, groups: 0, nextSpawn: Infinity, left: 0 });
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
}));
