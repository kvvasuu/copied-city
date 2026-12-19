import { system } from "koota";
import { Time } from "./traits";

export const updateTime = system((world, elapsed: number) => {
  world.set(Time, { delta: elapsed - world.get(Time)!.elapsed, elapsed });
});
