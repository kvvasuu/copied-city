import { createAdded, createQuery, Not, R, system } from "koota";
import { random } from "math/random";
import { bossActions } from "../boss/actions";
import { Boss } from "../boss/traits";
import { Destroyed, DropChance, Health } from "../combat/traits";
import { Position } from "../ecs/traits";
import { enemyActions } from "../enemies/actions";
import { DRONE, HEAVY } from "../enemies/config";
import { IsEnemy } from "../enemies/traits";
import { itemActions } from "../items/actions";
import { timeActions } from "../time/actions";
import { Time } from "../time/traits";
import { towerActions } from "../tower/actions";
import { isTowerLost } from "../tower/values";
import { victoryActions } from "../victory/actions";
import { LAST_WAVE } from "../victory/config";
import { Victory } from "../victory/traits";
import { DRONE_TURN, drawPause, getCrowd, HEAVY_TURN, LAST_KILL_TIME, MIN_TURN } from "./config";
import { drawFormation } from "./formations";
import { avoidHeavies, findPlace, findStart, isHidden, isNear } from "./places";
import { Wave } from "./traits";

const alive = createQuery(IsEnemy, Not(Destroyed));

/** How many of the `count` still to come are in the next of the `groups`. By chance, but all until the last one. */
const drawShare = (count: number, groups: number) => Math.floor(count / groups + Math.random());

/** Lets the enemies of the wave come, one after the other. */
export const spawnEnemies = system((world) => {
  const { elapsed } = world.get(Time)!;
  const wave = world.get(Wave)!;
  if (elapsed < wave.nextSpawn || isTowerLost(world)) return;

  if (wave.boss) {
    wave.boss = false;
    wave.nextSpawn = Infinity;
    bossActions(world).spawn();
    return;
  }

  const { count, interval, spread, place } = wave.formation;

  if (wave.left === 0) {
    if (world.query(alive).length > getCrowd(wave.number)) return;
    const side = Math.random() * 2 * Math.PI;
    // Tries another one in the next frame. Wide groups have to come from the side of the player, also twice in a row
    if (isHidden(side, spread) || (spread < MIN_TURN && isNear(side, wave.side, MIN_TURN))) return;
    wave.side = side;
    wave.turn = random.sign(Math.random);
    wave.left = count;

    if (drawShare(wave.heavies, wave.groups) > 0) {
      wave.heavies--;
      const heavySide = avoidHeavies(world, side + random.sign(Math.random) * HEAVY_TURN);
      enemyActions(world).spawnHeavy(findPlace(heavySide, HEAVY), heavySide + Math.PI);
    }
    for (let i = drawShare(wave.drones, wave.groups) - 1; i >= 0; i--) {
      wave.drones--;
      enemyActions(world).spawnDrone(findPlace(side + i * wave.turn * DRONE_TURN, DRONE));
    }
    wave.groups--;
  }

  const side = avoidHeavies(world, wave.side + wave.turn * spread * place(count - wave.left, count));
  const start = findStart(side);
  // None where the way is blocked
  if (start) enemyActions(world).spawnRunner(start, side + Math.PI);

  wave.left--;
  if (wave.left > 0) {
    wave.nextSpawn = elapsed + interval;
    return;
  }
  wave.formation = drawFormation(wave.number, wave.formation);
  wave.nextSpawn = wave.groups > 0 ? elapsed + drawPause(wave.number, wave.pause) : Infinity;
});

const Added = createAdded();
const justDestroyed = createQuery(R(Health), IsEnemy, Not(Boss), Added(Destroyed));

/** Slows the time down as the player destroys the last enemy of a wave. One that blows up still has some life. */
export const slowLastKill = system((world) => {
  world.query(justDestroyed).each(({ value }) => {
    if (value > 0 || world.get(Wave)!.nextSpawn < Infinity || world.queryFirst(alive) || isTowerLost(world)) return;
    timeActions(world).slowDown(LAST_KILL_TIME);
  });
});

/**
 * The last enemy of a wave leaves an upgrade and no drop. The tower recovers then, also from shots still in the air.
 * The next wave waits until the player has taken the upgrade. After the last wave the player has won, and it only comes
 * if they go on.
 */
export const endWave = system((world) => {
  const { number, nextSpawn, end } = world.get(Wave)!;
  if (number === 0 || nextSpawn < Infinity || isTowerLost(world)) return;

  const enemy = world.queryFirst(alive);
  if (!enemy) {
    towerActions(world).restore();
    // It still falls apart
    if (world.queryFirst(Boss)) return;
    const { stage } = world.get(Victory)!;
    if (number !== LAST_WAVE || stage === "over") itemActions(world).showUpgrade(end);
    else if (!stage) victoryActions(world).win();
    return;
  }
  end.copy(enemy.get(Position)!);
  if (enemy.has(DropChance) && world.query(alive).length === 1) enemy.remove(DropChance);
});
