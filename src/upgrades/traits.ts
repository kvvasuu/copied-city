import { trait } from "koota";
import type { UpgradeName } from "./config";

export const createLevels = (): Record<UpgradeName, number> => ({
  fireRate: 0,
  damage: 0,
  dash: 0,
  dashReset: 0,
  chainReaction: 0,
  piercing: 0,
});

/** Of the world. How many times the player has taken each upgrade. */
export const UpgradeLevels = trait(createLevels);
