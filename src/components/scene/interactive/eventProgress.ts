import { uniform } from "three/tsl";
import type { Node } from "three/webgpu";
import { gameTime } from "../../../gameClock";

/** The time of an event that hasn't happened yet. */
export const NEVER = 1e6;

/** Goes from 0 to 1 in `duration` seconds from `start`. */
export const progressSince = (start: Node<"float">, duration: number) => gameTime.sub(start).div(duration).clamp(0, 1);

/** Goes from 0 to 1 in `duration` seconds after an event, from the time in `userData[event]` of the mesh. */
export const createEventProgress = (event: string, duration: number) =>
  progressSince(
    uniform(NEVER).onObjectUpdate(({ object }) => object?.userData[event]),
    duration,
  );
