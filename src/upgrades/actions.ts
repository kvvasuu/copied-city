import { createActions } from "koota";
import { useStatusStore } from "../stores/statusStore";
import type { UpgradeName } from "./config";
import { UpgradeLevels } from "./traits";
import { getChoices } from "./values";

export const upgradeActions = createActions((world) => ({
  reset: () => world.set(UpgradeLevels, { fireRate: 0, damage: 0, dash: 0 }),

  /** Lets the player choose an upgrade, while the game stands still. */
  offer: () => {
    if (getChoices(world).length > 0) useStatusStore.setState({ paused: true, page: "upgrade" });
  },

  /** Takes the chosen upgrade, and the game goes on. */
  take: (name: UpgradeName) => {
    const levels = world.get(UpgradeLevels)!;
    world.set(UpgradeLevels, { ...levels, [name]: levels[name] + 1 });
    useStatusStore.setState({ paused: false, page: null });
  },
}));
