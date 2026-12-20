import { createQuery, Not, type World } from "koota";
import { Boss } from "../boss/traits";
import { Destroyed } from "../combat/traits";
import { IsEnemy, Landing } from "../enemies/traits";
import { Time } from "../time/traits";
import { isTowerLost } from "../tower/values";
import { Wave } from "../waves/traits";

const bosses = createQuery(Boss);
const alive = createQuery(IsEnemy, Not(Destroyed));

/** The music from the first enemy of a wave to the last one. The boss has its own, once it has landed. */
export function getMusic(world: World): "battle" | "boss" | null {
  const { number, startsAt, nextSpawn, boss: isBossComing } = world.get(Wave)!;
  const { elapsed } = world.get(Time)!;
  if (number === 0 || elapsed < startsAt || isBossComing || isTowerLost(world)) return null;

  const boss = world.queryFirst(bosses);
  if (boss) return boss.has(Destroyed) || elapsed < (boss.get(Landing)?.at ?? 0) ? null : "boss";
  return nextSpawn < Infinity || world.queryFirst(alive) ? "battle" : null;
}
