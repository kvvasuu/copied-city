import { trait } from "koota";
import type { UpgradeName } from "./config";

/** Of the world. How many times the player has taken each upgrade. */
export const UpgradeLevels = trait((): Record<UpgradeName, number> => ({ fireRate: 0, damage: 0, dash: 0 }));
