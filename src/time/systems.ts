import { system } from "koota";
import { timeActions } from "./actions";
import { SlowMotion, Time } from "./traits";

export const updateTime = system((world, elapsed: number) => {
  world.set(Time, { delta: elapsed - world.get(Time)!.elapsed, elapsed });
});

export const endSlowMotion = system((world) => {
  const slowMotion = world.get(SlowMotion);
  if (slowMotion && world.get(Time)!.elapsed >= slowMotion.end) timeActions(world).reset();
});
