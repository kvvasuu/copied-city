import { createActions, type Entity } from "koota";
import { Box3, Vector3 } from "three";
import { combatActions } from "../combat/actions";
import { Armored, Destroyed, DropChance, HasModel, Shards, Solid, Staggered, Sturdy } from "../combat/traits";
import { Position } from "../ecs/traits";
import { kickUpDust } from "../effects/dust";
import { enemyActions } from "../enemies/actions";
import { Landing, Shooter } from "../enemies/traits";
import { playSound } from "../sound/sounds";
import { timeActions } from "../time/actions";
import { Time } from "../time/traits";
import { waveActions } from "../waves/actions";
import { getReturns } from "../waves/config";
import { Wave } from "../waves/traits";
import {
  ARMOR,
  BOSS,
  FALL_APART_TIME,
  INTRO,
  LANDING_PLACE,
  OPEN_TIME,
  RAM_DAMAGE,
  ROUNDS,
  SIZE,
  SLOW_TIME,
  SWEEP_SPEED,
} from "./config";
import { Boss } from "./traits";
import { LANDING_HEADING } from "./way";

const [width, height, length] = SIZE;
const BOX = new Box3(new Vector3(-width, 0, -length), new Vector3(width, height, length));

export const bossActions = createActions((world) => ({
  /** Lets it come from the sky, behind the force field. */
  spawn: () => {
    const { elapsed } = world.get(Time)!;
    const { fall, rest, front, side, pullBack, far } = INTRO;
    const landsAt = elapsed + fall;

    const [gun] = ROUNDS;
    const returns = getReturns(world.get(Wave)!.number);
    const health = BOSS.health * (1 + returns);
    const boss = enemyActions(world).spawn({ ...BOSS, health }, LANDING_PLACE, LANDING_HEADING);
    boss.remove(DropChance);
    boss.get(Landing)!.at = landsAt;
    // Closed from the start
    boss.get(Armored)!.closedAt = -1e6;
    boss.add(Boss, HasModel, Shooter({ gun, left: gun.series }));
    boss.add(Sturdy({ ramDamage: RAM_DAMAGE, staggerTime: OPEN_TIME }), Solid(BOX));
    boss.get(Boss)!.startsAt = landsAt + rest + (returns > 0 ? 0 : front + side) + pullBack + far;
    playSound("bossFall", boss.get(Position)!);
  },

  land: (entity: Entity) => {
    const position = entity.get(Position)!;
    const { x, z } = position;
    playSound("bossLand", position);
    combatActions(world).shake(position, 3, 0.9);
    kickUpDust({ x, y: 0.2, z }, { x, y: 1, z }, 7, 2);
  },

  /** Closes its armor, for the `next` round or the same one again. It goes the other way then. */
  closeArmor: (entity: Entity, next: boolean) => {
    const { elapsed } = world.get(Time)!;
    const boss = entity.get(Boss)!;
    boss.turn *= -1;
    if (next) {
      boss.round++;
      boss.callsAt = elapsed;
    }

    const gun = ROUNDS[boss.round];
    entity.remove(Staggered);
    entity.add(Armored({ shape: ARMOR, closedAt: elapsed }));
    entity.set(Shooter, { gun, left: gun.series });
    entity.get(Shards)!.firesAt = elapsed + gun.interval;
    playSound("armorClose", entity.get(Position)!);
    combatActions(world).shake(entity.get(Position)!, 1);
  },

  /** Blows it up. The other enemies fall apart with it, and no more come. */
  fall: (entity: Entity) => {
    const position = entity.get(Position)!;
    const { x, z } = position;
    const destroyed = entity.get(Destroyed)!;
    entity.set(Destroyed, { ...destroyed, end: destroyed.start + FALL_APART_TIME });
    combatActions(world).blast(position, 2, 1.5);
    enemyActions(world).sweep(position, SWEEP_SPEED);
    waveActions(world).stop();
    timeActions(world).slowDown(SLOW_TIME);
    playSound("bossBlast", position);
    combatActions(world).shake(position, 3, 1);
    kickUpDust({ x, y: 0.3, z }, { x, y: 1, z }, 7, 2);
  },
}));
