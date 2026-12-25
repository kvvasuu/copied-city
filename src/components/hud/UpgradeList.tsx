import { useTrait } from "koota/react";
import { IS_TOUCH } from "../../device";
import { UPGRADES, type UpgradeName } from "../../upgrades/config";
import { UpgradeLevels } from "../../upgrades/traits";
import { getUnit, getValue } from "../../upgrades/values";
import { world } from "../../world";
import Box from "../world-ui/Box";
import Label from "../world-ui/Label";
import Shape from "../world-ui/Shape";
import { BROWN, PAPER } from "../world-ui/theme";
import { ICON_HEIGHT, ICON_WIDTH } from "./Card";
import { useHalfSize } from "./units";
import { upgradeIcons } from "./upgradeIcons";

const STEP = IS_TOUCH ? 66 : 76;
/** What an upright phone has over and under the rows, from the first one to the last. On a short one they get closer. */
const OTHERS_HEIGHT = 530;
const WIDTH = 330;
const ICON_SCALE = 0.72;
const TEXT_X = ICON_WIDTH * ICON_SCALE + 18;
/** The squares that show how many times an upgrade was taken. */
const MARK_SIZE = 11;
const MARK_STEP = 19;

const names = Object.keys(UPGRADES) as UpgradeName[];

/** The upgrades that the player has taken. Goes up and to the left from its bottom right corner. */
export default function UpgradeList() {
  const levels = useTrait(world, UpgradeLevels)!;
  const taken = names.filter((name) => levels[name] > 0);
  const { halfHeight, isPortrait } = useHalfSize();
  const room = IS_TOUCH && isPortrait ? 2 * halfHeight - OTHERS_HEIGHT : Infinity;
  const step = Math.min(room / Math.max(taken.length - 1, 1), STEP);

  // The others are there too, so that nothing compiles once they show up
  return names.map((name) => {
    const { title, effect, unit, values } = UPGRADES[name];
    const steps = unit ? values.slice(1) : [];
    const level = levels[name];
    const levelUnit = getUnit(name, level);
    const row = taken.length - 1 - taken.indexOf(name);

    return (
      <group key={name} visible={level > 0} position={[-WIDTH, row * step + (ICON_HEIGHT * ICON_SCALE) / 2, 0]}>
        <group position-x={(ICON_WIDTH * ICON_SCALE) / 2} scale={ICON_SCALE}>
          <Box width={ICON_WIDTH} height={ICON_HEIGHT} color={PAPER} opacity={0.85} />
          <Shape width={ICON_WIDTH} height={ICON_HEIGHT} color={BROWN} opacityNode={upgradeIcons[name]} />
        </group>

        <Label size={24} letterSpacing={2} color={PAPER} anchor="left" position={[TEXT_X, 13, 0]}>
          {title}
        </Label>
        <Label size={17} letterSpacing={1.2} anchor="left" position={[TEXT_X, -14, 0]}>
          {levelUnit ? `${getValue(name, level)} ${levelUnit}` : effect}
        </Label>

        {steps.map((value, index, { length }) => (
          <group key={value} position={[WIDTH - MARK_SIZE / 2 - (length - 1 - index) * MARK_STEP, 13, 0]}>
            {/* A new one when it fills, as materials keep the nodes they started with */}
            <Box
              key={index < level ? "full" : "empty"}
              width={MARK_SIZE}
              height={MARK_SIZE}
              color={PAPER}
              opacity={index < level ? 1 : 0.3}
            />
          </group>
        ))}
      </group>
    );
  });
}
