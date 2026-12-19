import { createQuery, type World } from "koota";
import { Health, IsTower } from "./traits";

const towers = createQuery(IsTower);

/** Whether the tower has no life left. Its `LastHit` is the one that took it then. */
export const isTowerLost = (world: World) => world.queryFirst(towers)?.get(Health)!.value === 0;
