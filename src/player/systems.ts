import { system } from "koota";
import { playSound } from "../sound/sounds";
import { Time } from "../time/traits";
import { EMPTY_TIME, RECOVER_TIME } from "./config";
import { Energy } from "./traits";
import { isExhausted } from "./values";

/** The pod gets its energy back once nothing has hit it for a while. */
export const recoverEnergy = system((world) => {
  const energy = world.get(Energy)!;
  if (energy.hits === 0) return;
  const exhausted = isExhausted(world);
  if (world.get(Time)!.elapsed - energy.hitAt <= (exhausted ? EMPTY_TIME : RECOVER_TIME)) return;
  energy.hits = 0;
  if (exhausted) playSound("powerUp");
});
