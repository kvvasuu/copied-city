import { createQuery, Not, type World } from "koota";
import { Destroyed } from "../combat/traits";
import { IsEnemy } from "../enemies/traits";
import { Wave } from "./traits";

const alive = createQuery(IsEnemy, Not(Destroyed));

/** Whether nothing is left of the wave and no more of it comes. Also before the first one. */
export const isWaveOver = (world: World) => world.get(Wave)!.nextSpawn === Infinity && !world.queryFirst(alive);
