import { useEffect, useState } from "react";
import { IS_TOUCH } from "../../device";
import { playSound } from "../../sound/sounds";
import { useStatusStore } from "../../stores/statusStore";
import { wakeUi } from "../../uiClock";
import { upgradeActions } from "../../upgrades/actions";
import { drawChoices } from "../../upgrades/values";
import { world } from "../../world";
import Fade from "../world-ui/Fade";
import Shape from "../world-ui/Shape";
import { BROWN } from "../world-ui/theme";
import Arrow from "./Arrow";
import Card, { CARD_HEIGHT, CARD_WIDTH, ICON_HEIGHT, ICON_WIDTH } from "./Card";
import { setCursor } from "./cursor";
import KeyHints, { HINTS_BOTTOM, HINTS_RIGHT } from "./KeyHints";
import Title from "./Title";
import { upgradeIcons } from "./upgradeIcons";
import { useHalfSize } from "./units";
import useMenuKeys from "./useMenuKeys";
import useReady from "./useReady";
import Veil from "./Veil";

/** From the middle of one card to the next. */
const STEP = 623;
/** On a narrow screen the cards get smaller to keep this much space on each side. */
const MIN_MARGIN = 40;
/** On a screen narrower than this, as a part of its height, they go under each other and have the room to be bigger. */
const COLUMN_BELOW = 1.2;
const COLUMN_STEP = IS_TOUCH ? 122 : 219;
const COLUMN_SCALE = IS_TOUCH ? 1.12 : 1.4;
/** From the top of the cards to the title. */
const TITLE_GAP = IS_TOUCH ? 48 : 130;
/** Of both of them, so that a phone on its side has room for the title too. */
const Y = IS_TOUCH ? -36 : 0;

/**
 * Lets the player choose what an upgrade makes better, with the mouse or with `A`, `D` and `E`. In a column `W` and `S`
 * choose instead. A finger takes one at once. Then the game goes on.
 */
export default function UpgradeScreen() {
  const visible = useStatusStore((state) => state.page === "upgrade");
  const { halfWidth, halfHeight } = useHalfSize();
  const isColumn = IS_TOUCH || halfWidth < COLUMN_BELOW * halfHeight;
  const enabled = useReady(visible);
  // Only as it opens, so the cards stay as they were while they fade out
  const [choices, setChoices] = useState(() => drawChoices(world));
  const [chosen, setChosen] = useState(IS_TOUCH ? -1 : 1);

  useEffect(() => {
    if (!visible) return;
    const next = drawChoices(world);
    setChoices(next);
    setChosen(IS_TOUCH ? -1 : Math.floor(next.length / 2));
  }, [visible]);

  useEffect(wakeUi, [choices, chosen]);

  const choose = (index: number) => {
    if (index !== chosen) playSound("hover");
    setChosen(index);
  };

  useMenuKeys(enabled, ({ code, repeat }) => {
    if (repeat) return;
    if (code === (isColumn ? "KeyW" : "KeyA") || code === (isColumn ? "ArrowUp" : "ArrowLeft"))
      choose(Math.max(chosen - 1, 0));
    else if (code === (isColumn ? "KeyS" : "KeyD") || code === (isColumn ? "ArrowDown" : "ArrowRight"))
      choose(Math.min(chosen + 1, choices.length - 1));
    else if ((code === "KeyE" || code === "Enter") && choices[chosen]) upgradeActions(world).take(choices[chosen].name);
  });

  // From the middle of the first card to the one of the last
  const length = (choices.length - 1) * (isColumn ? COLUMN_STEP : STEP);
  const width = (isColumn ? 0 : length) + CARD_WIDTH;
  const scale = Math.min((2 * (halfWidth - MIN_MARGIN)) / width, isColumn ? COLUMN_SCALE : 1);
  const top = (((isColumn ? length : 0) + CARD_HEIGHT) / 2) * scale;

  return (
    <Fade visible={visible}>
      <Veil color="#f8e8b4" strength={0.45} fringe={5} />

      <group position-y={Y + top + TITLE_GAP}>
        <Title color={BROWN}>UPGRADE</Title>
      </group>

      <group position-y={Y} scale={scale}>
        {choices.map(({ name, title, details }, index) => (
          <group
            key={index}
            position={isColumn ? [0, length / 2 - index * COLUMN_STEP, 0] : [index * STEP - length / 2, 0, 0]}
          >
            <Card
              title={title}
              details={details}
              iconNode={upgradeIcons[name]}
              chosen={index === chosen}
              {...(enabled && {
                onClick: () => upgradeActions(world).take(name),
                onPointerOver: () => {
                  choose(index);
                  setCursor("pointer");
                },
                onPointerOut: () => setCursor(""),
              })}
            />
            {index > 0 && !IS_TOUCH && (
              <group
                position={isColumn ? [0, COLUMN_STEP / 2, 0] : [-STEP / 2, 0, 0]}
                rotation-z={isColumn ? -Math.PI / 2 : 0}
              >
                <Arrow direction={index <= chosen ? "left" : "right"} />
              </group>
            )}
          </group>
        ))}
      </group>

      {/* Drawn only behind the loading screen, like the others in <UpgradeList>, so that it doesn't compile later */}
      <group visible={false}>
        <Shape width={ICON_WIDTH} height={ICON_HEIGHT} color={BROWN} opacityNode={upgradeIcons.repair} />
      </group>

      {!IS_TOUCH && (
        <group position={[halfWidth - HINTS_RIGHT, HINTS_BOTTOM - halfHeight, 0]}>
          <KeyHints hints={["take", isColumn ? "select" : "choose"]} />
        </group>
      )}
    </Fade>
  );
}
