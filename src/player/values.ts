import type { World } from "koota";
import { MAX_HITS } from "./config";
import { Energy } from "./traits";

/** Whether the pod has no energy left. It is slow then, hardly shoots and can't dash. */
export const isExhausted = (world: World) => world.get(Energy)!.hits >= MAX_HITS;
