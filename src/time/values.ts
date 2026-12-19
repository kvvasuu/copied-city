import type { World } from "koota";
import { lerp, remapClamp } from "math";
import { easing } from "math/time";
import { SLOWEST } from "./config";
import { SlowMotion, Time } from "./traits";

/** How fast the time goes, as a part of its usual speed. */
export function getSpeed(world: World) {
  const slowMotion = world.get(SlowMotion);
  if (!slowMotion) return 1;
  const { start, end } = slowMotion;
  return lerp(SLOWEST, 1, easing.cubicIn(remapClamp(world.get(Time)!.elapsed, start, end, 0, 1)));
}
