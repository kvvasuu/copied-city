import { Global, Not, R, Self, type World } from "koota";
import { combatActions } from "../combat/actions";
import { Health, Hologram, IsTower } from "../combat/traits";
import { characterStatus } from "../components/player/characterStatus";
import { Position } from "../ecs/traits";
import { enemyActions } from "../enemies/actions";
import { BREAK_TIME } from "../enemies/config";
import { Time } from "../time/traits";
import { Training } from "../training/traits";
import { upgradeActions } from "../upgrades/actions";
import { itemActions } from "./actions";
import { COLLECT_DISTANCE, DROP_REPAIR } from "./config";
import { IsDrop, PickedUp } from "./traits";

/**
 * Whether the tower has something to repair, which it can't once it's lost. In the training, and until the tower is
 * defended, any drop can be taken.
 */
function needsDrops(world: World) {
  const tower = world.queryFirst(IsTower, Hologram);
  if (!tower || world.get(Training)!.stage !== null) return true;
  const { value, max } = tower.get(Health)!;
  return value > 0 && value < max;
}

/** Picks up the drops around the player, if the tower needs them. The others stay for later. */
export function collectDrops(world: World) {
  world.query(R(Position), IsDrop, Not(PickedUp), Self).each((position, drop) => {
    if (characterStatus.position.distanceToSquared(position) >= COLLECT_DISTANCE ** 2 || !needsDrops(world)) return;
    itemActions(world).pickUp(drop);
    combatActions(world).repairTower(DROP_REPAIR);
  });
}

/**
 * Takes the items that have disappeared out of the world. After an upgrade the player chooses what it makes better, and the
 * next wave comes.
 */
export function removePickedUp(world: World) {
  world.query(R(PickedUp, Global(Time)), Self).each((pickedUp, time, item) => {
    if (time.elapsed < pickedUp.end) return;
    if (!item.has(IsDrop)) {
      upgradeActions(world).offer();
      itemActions(world).hideUpgrade();
      enemyActions(world).startWave(BREAK_TIME);
    }
    item.destroy();
  });
}
