import type { World } from "koota";
import { Time } from "./traits";

export function updateTime(world: World, elapsed: number) {
  world.set(Time, { delta: elapsed - world.get(Time)!.elapsed, elapsed });
}
