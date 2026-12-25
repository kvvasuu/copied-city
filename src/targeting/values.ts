import type { World } from "koota";
import { Hittable } from "../combat/traits";
import { IS_TOUCH } from "../device";
import { IsLockCandidate, IsLocked } from "./traits";

/**
 * What the player aims at without having to: the locked target, and with fingers also the one that would be locked on, if
 * it can be hit.
 */
export const getTarget = (world: World) =>
  world.queryFirst(IsLocked) ?? (IS_TOUCH ? world.queryFirst(IsLockCandidate, Hittable) : undefined);
