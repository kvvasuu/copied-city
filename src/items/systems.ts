import { Global, Not, R, Self, type World } from "koota";
import { combatActions } from "../combat/actions";
import { characterStatus } from "../components/player/characterStatus";
import { Position } from "../ecs/traits";
import { Time } from "../time/traits";
import { upgradeActions } from "../upgrades/actions";
import { itemActions } from "./actions";
import { COLLECT_DISTANCE, DROP_REPAIR } from "./config";
import { IsDrop, PickedUp } from "./traits";

/** Picks up the drops around the player. */
export function collectDrops(world: World) {
  world.query(R(Position), IsDrop, Not(PickedUp), Self).each((position, drop) => {
    if (characterStatus.position.distanceToSquared(position) >= COLLECT_DISTANCE ** 2) return;
    itemActions(world).pickUp(drop);
    combatActions(world).repairTower(DROP_REPAIR);
  });
}

/** Takes the items that have disappeared out of the world. After an upgrade the player chooses what it makes better. */
export function removePickedUp(world: World) {
  world.query(R(PickedUp, Global(Time)), Self).each((pickedUp, time, item) => {
    if (time.elapsed < pickedUp.end) return;
    if (!item.has(IsDrop)) upgradeActions(world).offer();
    item.destroy();
  });
}
