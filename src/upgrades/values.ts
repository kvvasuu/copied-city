import type { World } from "koota";
import { UPGRADES, type UpgradeName } from "./config";
import { UpgradeLevels } from "./traits";

/** What something is at now, with the upgrades. */
export const getUpgradeValue = (world: World, name: UpgradeName) =>
  UPGRADES[name].values[world.get(UpgradeLevels)![name]];

/** The upgrades that are not at their last value, with what they change it from and to. */
export function getChoices(world: World) {
  const levels = world.get(UpgradeLevels)!;
  return (Object.keys(UPGRADES) as UpgradeName[])
    .filter((name) => levels[name] < UPGRADES[name].values.length - 1)
    .map((name) => {
      const { values, ...texts } = UPGRADES[name];
      return { name, ...texts, from: values[levels[name]], to: values[levels[name] + 1] };
    });
}
