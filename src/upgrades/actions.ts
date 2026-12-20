import { createActions } from "koota";
import { playSound } from "../sound/sounds";
import { useStatusStore } from "../stores/statusStore";
import { towerActions } from "../tower/actions";
import type { ChoiceName } from "./config";
import { createLevels, UpgradeLevels } from "./traits";

export const upgradeActions = createActions((world) => ({
  reset: () => world.set(UpgradeLevels, createLevels()),

  /** Lets the player choose an upgrade, while the game stands still. */
  offer: () => useStatusStore.setState({ paused: true, page: "upgrade" }),

  /** Takes the chosen upgrade, and the game goes on. */
  take: (name: ChoiceName) => {
    const levels = world.get(UpgradeLevels)!;
    if (name === "repair") towerActions(world).repair(Infinity);
    else world.set(UpgradeLevels, { ...levels, [name]: levels[name] + 1 });
    useStatusStore.setState({ paused: false, page: null });
    playSound("upgrade");
  },
}));
