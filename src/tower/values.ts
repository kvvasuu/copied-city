import { createQuery, type World } from "koota";
import { Health } from "../combat/traits";
import { IsTower } from "./traits";

const towers = createQuery(IsTower);

export const getTower = (world: World) => world.queryFirst(towers)!;

/** Whether the tower has no life left. Its `LastHit` is the one that took it then. */
export const isTowerLost = (world: World) => getTower(world).get(Health)!.value === 0;
