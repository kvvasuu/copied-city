import { createQuery, Global, Not, R, Self, system, type World } from "koota";
import { Health } from "../combat/traits";
import { Position } from "../ecs/traits";
import { characterStatus } from "../player/characterStatus";
import { playSound } from "../sound/sounds";
import { Time } from "../time/traits";
import { towerActions } from "../tower/actions";
import { Hologram } from "../tower/traits";
import { getTower } from "../tower/values";
import { Training } from "../training/traits";
import { upgradeActions } from "../upgrades/actions";
import { waveActions } from "../waves/actions";
import { itemActions } from "./actions";
import { COLLECT_DISTANCE, DROP_REPAIR } from "./config";
import { Expires, IsDrop, PickedUp } from "./traits";

/**
 * Whether the tower has something to repair, which it can't once it's lost. In the training, and until the tower is
 * defended, any drop can be taken.
 */
function needsDrops(world: World) {
  const tower = getTower(world);
  if (!tower.has(Hologram) || world.get(Training)!.stage !== null) return true;
  const { value, max } = tower.get(Health)!;
  return value > 0 && value < max;
}

const drops = createQuery(R(Position), IsDrop, Not(PickedUp), Self);

/** Picks up the drops around the player, if the tower needs them. */
export const collectDrops = system((world) => {
  world.query(drops).each((position, drop) => {
    if (characterStatus.position.distanceToSquared(position) >= COLLECT_DISTANCE ** 2 || !needsDrops(world)) return;
    itemActions(world).pickUp(drop);
    playSound("pickup");
    towerActions(world).repair(DROP_REPAIR);
  });
});

const expiring = createQuery(R(Expires, Global(Time)), Not(PickedUp), Self);

/** Takes the drops out of the world that the player has left for too long. */
export const removeExpired = system((world) => {
  world.query(expiring).each(({ at }, { elapsed }, drop) => {
    if (elapsed >= at) drop.destroy();
  });
});

const pickedUpItems = createQuery(R(PickedUp, Global(Time)), Self);

/**
 * Takes the items that have disappeared out of the world. After an upgrade the player chooses what it makes better, and the
 * next wave comes.
 */
export const removePickedUp = system((world) => {
  world.query(pickedUpItems).each((pickedUp, time, item) => {
    if (time.elapsed < pickedUp.end) return;
    if (!item.has(IsDrop)) {
      upgradeActions(world).offer();
      itemActions(world).hideUpgrade();
      waveActions(world).start();
    }
    item.destroy();
  });
});
