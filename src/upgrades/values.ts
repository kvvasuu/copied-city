import type { World } from "koota";
import { random } from "math/random";
import { CHOICES, UPGRADES, type UpgradeName } from "./config";
import { UpgradeLevels } from "./traits";

const names = Object.keys(UPGRADES) as UpgradeName[];

/** What something is at now, with the upgrades. */
export const getUpgradeValue = (world: World, name: UpgradeName) =>
  UPGRADES[name].values[world.get(UpgradeLevels)![name]];

/** The upgrades that are not at their last value. */
export function getAvailable(world: World) {
  const levels = world.get(UpgradeLevels)!;
  return names.filter((name) => levels[name] < UPGRADES[name].values.length - 1);
}

/** Other random upgrades each time, with two lines about what each of them does. */
export function drawChoices(world: World) {
  const levels = world.get(UpgradeLevels)!;
  const drawn = getAvailable(world);
  while (drawn.length > CHOICES) drawn.splice(random.int(Math.random, 0, drawn.length - 1), 1);

  return drawn.map((name) => {
    const { title, effect, more, unit, values } = UPGRADES[name];
    const change = `${values[levels[name]]} > ${values[levels[name] + 1]} ${unit}`;
    return { name, title, details: [effect, more ?? change] as [string, string] };
  });
}
