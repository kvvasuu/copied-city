import { useEffect, useState } from "react";
import { playSound } from "../../sound/sounds";
import { useStatusStore } from "../../stores/statusStore";
import { wakeUi } from "../../uiClock";
import { upgradeActions } from "../../upgrades/actions";
import type { UpgradeName } from "../../upgrades/config";
import { drawChoices } from "../../upgrades/values";
import { world } from "../../world";
import Fade from "../world-ui/Fade";
import { BROWN } from "../world-ui/theme";
import Arrow from "./Arrow";
import Card, { CARD_WIDTH } from "./Card";
import { setCursor } from "./cursor";
import KeyHints from "./KeyHints";
import Title from "./Title";
import { upgradeIcons } from "./upgradeIcons";
import { useHalfWidth } from "./units";
import useMenuKeys from "./useMenuKeys";
import useReady from "./useReady";
import Veil from "./Veil";

/** From the middle of one card to the next. */
const STEP = 623;
const TITLE_Y = 180;
/** From the right edge and the middle of the screen, as on the pages. */
const HINTS_RIGHT = 101;
const HINTS_Y = -411;
/** On a narrow screen the cards get smaller to keep this much space on each side. */
const MIN_MARGIN = 40;

/** Lets the player choose what an upgrade makes better, with the mouse or with `A`, `D` and `E`. Then the game goes on. */
export default function UpgradeScreen() {
  const visible = useStatusStore((state) => state.page === "upgrade");
  const halfWidth = useHalfWidth();
  const enabled = useReady(visible);
  // Only as it opens, so the cards stay as they were while they fade out
  const [choices, setChoices] = useState(() => drawChoices(world));
  const [chosen, setChosen] = useState(1);

  useEffect(() => {
    if (!visible) return;
    const next = drawChoices(world);
    setChoices(next);
    setChosen(Math.floor(next.length / 2));
  }, [visible]);

  useEffect(wakeUi, [choices, chosen]);

  const choose = (index: number) => {
    if (index !== chosen) playSound("hover");
    setChosen(index);
  };
  const take = (name: UpgradeName) => {
    playSound("click");
    upgradeActions(world).take(name);
  };

  useMenuKeys(enabled, ({ code, repeat }) => {
    if (repeat) return;
    if (code === "KeyA" || code === "ArrowLeft") choose(Math.max(chosen - 1, 0));
    else if (code === "KeyD" || code === "ArrowRight") choose(Math.min(chosen + 1, choices.length - 1));
    else if (code === "KeyE" || code === "Enter") take(choices[chosen].name);
  });

  const left = ((choices.length - 1) * -STEP) / 2;
  const width = -2 * left + CARD_WIDTH;

  return (
    <Fade visible={visible}>
      <Veil color="#f8e8b4" strength={0.45} fringe={5} />

      <group position-y={TITLE_Y}>
        <Title color={BROWN}>UPGRADE</Title>
      </group>

      <group scale={Math.min((2 * (halfWidth - MIN_MARGIN)) / width, 1)}>
        {choices.map(({ name, title, details }, index) => (
          <group key={index} position-x={left + index * STEP}>
            <Card
              title={title}
              details={details}
              iconNode={upgradeIcons[name]}
              chosen={index === chosen}
              {...(enabled && {
                onClick: () => take(name),
                onPointerOver: () => {
                  choose(index);
                  setCursor("pointer");
                },
                onPointerOut: () => setCursor(""),
              })}
            />
            {index > 0 && (
              <group position-x={-STEP / 2}>
                <Arrow direction={index <= chosen ? "left" : "right"} />
              </group>
            )}
          </group>
        ))}
      </group>

      <group position={[halfWidth - HINTS_RIGHT, HINTS_Y, 0]}>
        <KeyHints hints={["take", "choose"]} />
      </group>
    </Fade>
  );
}
