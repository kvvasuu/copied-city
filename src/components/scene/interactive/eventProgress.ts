import { smoothstep, uniform } from "three/tsl";
import type { Node } from "three/webgpu";
import { gameTime } from "../../../gameClock";

/** The time of an event that hasn't happened yet. */
export const NEVER = 1e6;

/** Goes from 0 to 1 in `duration` seconds from `start`. */
export const progressSince = (start: Node<"float">, duration: number) => gameTime.sub(start).div(duration).clamp(0, 1);

/** When an event was, from `userData[event]` of the mesh. */
export const createEventTime = (event: string) =>
  uniform(NEVER).onObjectUpdate(({ object }) => object?.userData[event]);

/** Goes from 0 to 1 in `duration` seconds after an event of the mesh. */
export const createEventProgress = (event: string, duration: number) =>
  progressSince(createEventTime(event), duration);

/** How red the tower's hologram and its bar of life are after a hit. Stays at 1 for a moment and goes to 0. */
export const towerPulse = (hitAt: Node<"float">) => smoothstep(0.35, 1, progressSince(hitAt, 1.2)).oneMinus();
