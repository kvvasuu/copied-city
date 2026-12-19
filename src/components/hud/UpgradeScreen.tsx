import { useEffect, useState } from "react";
import { useStatusStore } from "../../stores/statusStore";
import { wakeUi } from "../../uiClock";
import { upgradeActions } from "../../upgrades/actions";
import { getChoices } from "../../upgrades/values";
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
import Veil from "./Veil";

/** From the middle of one card to the next. */
const STEP = 623;
const TITLE_Y = 180;
/** From the right edge and the middle of the screen, as on the pages. */
const HINTS_RIGHT = 101;
const HINTS_Y = -411;
/** On a narrow screen the cards get smaller to keep this much space on each side. */
const MIN_MARGIN = 40;
/** A click or a key meant for the game doesn't choose yet, in milliseconds. */
const READY_TIME = 400;

/** Lets the player choose what an upgrade makes better, with the mouse or with `A`, `D` and `E`. Then the game goes on. */
export default function UpgradeScreen() {
  const visible = useStatusStore((state) => state.page === "upgrade");
  const halfWidth = useHalfWidth();
  const [enabled, setEnabled] = useState(false);
  // Only as it opens, so the cards stay as they were while they fade out
  const [choices, setChoices] = useState(() => getChoices(world));
  const [chosen, setChosen] = useState(1);

  useEffect(() => {
    if (!visible) return;
    const next = getChoices(world);
    setChoices(next);
    setChosen(Math.floor(next.length / 2));

    const timer = setTimeout(() => setEnabled(true), READY_TIME);
    return () => {
      clearTimeout(timer);
      setEnabled(false);
    };
  }, [visible]);

  useEffect(wakeUi, [choices, chosen]);

  useMenuKeys(enabled, ({ code, repeat }) => {
    if (repeat) return;
    if (code === "KeyA" || code === "ArrowLeft") setChosen(Math.max(chosen - 1, 0));
    else if (code === "KeyD" || code === "ArrowRight") setChosen(Math.min(chosen + 1, choices.length - 1));
    else if (code === "KeyE" || code === "Enter") upgradeActions(world).take(choices[chosen].name);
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
        {choices.map(({ name, title, effect, from, to, unit }, index) => (
          <group key={name} position-x={left + index * STEP}>
            <Card
              title={title}
              details={[effect, `${from} > ${to} ${unit}`]}
              iconNode={upgradeIcons[name]}
              chosen={index === chosen}
              {...(enabled && {
                onClick: () => upgradeActions(world).take(name),
                onPointerOver: () => {
                  setChosen(index);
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
