import { createActions } from "koota";
import { playSound } from "../sound/sounds";
import { useStatusStore } from "../stores/statusStore";
import type { UpgradeName } from "./config";
import { createLevels, UpgradeLevels } from "./traits";
import { getAvailable } from "./values";

export const upgradeActions = createActions((world) => ({
  reset: () => world.set(UpgradeLevels, createLevels()),

  /** Lets the player choose an upgrade, while the game stands still. */
  offer: () => {
    if (getAvailable(world).length > 0) useStatusStore.setState({ paused: true, page: "upgrade" });
  },

  /** Takes the chosen upgrade, and the game goes on. */
  take: (name: UpgradeName) => {
    const levels = world.get(UpgradeLevels)!;
    world.set(UpgradeLevels, { ...levels, [name]: levels[name] + 1 });
    useStatusStore.setState({ paused: false, page: null });
    playSound("upgrade");
  },
}));
