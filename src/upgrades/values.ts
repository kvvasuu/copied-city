import type { World } from "koota";
import { random } from "math/random";
import { Health } from "../combat/traits";
import { getTower } from "../tower/values";
import { CHOICES, REPAIR, UPGRADES, type ChoiceName, type UpgradeName } from "./config";
import { UpgradeLevels } from "./traits";

const names = Object.keys(UPGRADES) as UpgradeName[];

/** How many of the `later` ones a `level` has, 0 up to the last of the `values`. */
const getLater = (name: UpgradeName, level: number) => Math.max(level - UPGRADES[name].values.length + 1, 0);

/** What an upgrade gives at a `level`, and what that counts. */
export function getValue(name: UpgradeName, level: number) {
  const { values, later } = UPGRADES[name];
  const extra = getLater(name, level);
  return extra > 0 ? values[values.length - 1] + extra * later!.step : values[level];
}
export const getUnit = (name: UpgradeName, level: number) =>
  getLater(name, level) > 0 ? UPGRADES[name].later!.unit : UPGRADES[name].unit;

/** What something is at now, with the upgrades. */
export const getUpgradeValue = (world: World, name: UpgradeName) => getValue(name, world.get(UpgradeLevels)![name]);

interface Choice {
  name: ChoiceName;
  title: string;
  /** Two lines about what it does. */
  details: [string, string];
}

function describe(world: World, name: ChoiceName): Choice {
  if (name === "repair") {
    const { value, max } = getTower(world).get(Health)!;
    const { title, effect, unit } = REPAIR;
    return { name, title, details: [effect, `${Math.floor((100 * value) / max)} > 100 ${unit}`] };
  }
  const { title, effect, more, later } = UPGRADES[name];
  const level = world.get(UpgradeLevels)![name];
  const change = `${getValue(name, level)} > ${getValue(name, level + 1)} ${getUnit(name, level + 1)}`;
  const isLater = getLater(name, level + 1) > 0;
  return { name, title, details: isLater ? [later!.effect, change] : [effect, more ?? change] };
}

/** Takes random ones out until there are only `count` left. */
function leave(choices: ChoiceName[], count: number) {
  while (choices.length > count) choices.splice(random.int(Math.random, 0, choices.length - 1), 1);
  return choices;
}

/** Other random ones each time. The later upgrades and the repair only fill the places that the first ones leave. */
export function drawChoices(world: World) {
  const levels = world.get(UpgradeLevels)!;
  const isFirst = (name: UpgradeName) => getLater(name, levels[name] + 1) === 0;
  const first = leave(names.filter(isFirst), CHOICES);

  const rest: ChoiceName[] = names.filter(
    (name) => !isFirst(name) && getLater(name, levels[name]) < (UPGRADES[name].later?.levels ?? 0),
  );
  const { value, max } = getTower(world).get(Health)!;
  if (value < max) rest.push("repair");

  return [...first, ...leave(rest, CHOICES - first.length)].map((name) => describe(world, name));
}
