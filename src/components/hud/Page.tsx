import { useEffect, useState, type ReactNode } from "react";
import { IS_TOUCH } from "../../device";
import { useStatusStore } from "../../stores/statusStore";
import { wakeUi } from "../../uiClock";
import Fade from "../world-ui/Fade";
import Label from "../world-ui/Label";
import { BROWN } from "../world-ui/theme";
import ButtonList, { type ListedButton } from "./ButtonList";
import KeyHints, { HINTS_BOTTOM, HINTS_RIGHT } from "./KeyHints";
import Paper from "./Paper";
import { useHalfSize } from "./units";

/** From the left and from the top of the screen. */
const LIST_LEFT = 62;
export const CONTENT_TOP = IS_TOUCH ? 122 : 264;
/** On a phone on its side, which has its camera there, and on an upright one. */
const PHONE_LEFT = 105;
const UPRIGHT_PHONE_LEFT = 28;

const TITLE = { size: IS_TOUCH ? 42 : 54, letterSpacing: IS_TOUCH ? 9 : 11.5, anchor: "left" } as const;
const TITLE_Y = IS_TOUCH ? -74 : -116;
/** `BROWN` on the paper, see-through. */
const TITLE_SHADOW = "#9f9a84";

const BACK: ListedButton = {
  text: "Back",
  hint: "Return to the previous screen.",
  onClick: () => useStatusStore.setState({ page: null }),
};

interface PageProps {
  name: "controls" | "settings";
  title: string;
  /** Over the one that goes back. */
  buttons?: ListedButton[];
  wide?: boolean;
  /** From the top left corner of the screen. */
  children?: ReactNode;
}

/** From the left of the screen to what is on a page. */
export function usePageLeft() {
  const { isPortrait } = useHalfSize();
  return IS_TOUCH ? (isPortrait ? UPRIGHT_PHONE_LEFT : PHONE_LEFT) : LIST_LEFT;
}

/**
 * A page of the main menu and of the pause: a title, buttons on the left, and a strip that says what the chosen one does.
 * That is not on a phone, where nothing is chosen before it is used.
 */
export default function Page({ name, title, buttons = [], wide, children }: PageProps) {
  const visible = useStatusStore((state) => state.page === name);
  const { halfWidth, halfHeight } = useHalfSize();
  const left = usePageLeft();
  const [chosen, setChosen] = useState(0);
  const list = [...buttons, BACK];
  const { hint, slider } = list[chosen];
  const stripY = HINTS_BOTTOM - 2 * halfHeight;

  // After each change, as the buttons show their values
  useEffect(wakeUi);

  return (
    <Fade visible={visible}>
      <Paper />
      <group position={[-halfWidth, halfHeight, 0]}>
        <Label {...TITLE} color={TITLE_SHADOW} position={[left + 14, TITLE_Y - 9, 0]}>
          {title}
        </Label>
        <Label {...TITLE} color={BROWN} position={[left + 5, TITLE_Y, 0]}>
          {title}
        </Label>

        <group position={[left, -CONTENT_TOP, 0]}>
          <ButtonList buttons={list} enabled={visible} chosen={chosen} onChoose={setChosen} wide={wide} onPaper />
        </group>
        {children}

        {hint && !IS_TOUCH && (
          <Label size={26} letterSpacing={1.5} color={BROWN} anchor="left" position={[118, stripY, 0]}>
            {hint}
          </Label>
        )}
        {!IS_TOUCH && (
          <group position={[2 * halfWidth - HINTS_RIGHT, stripY, 0]}>
            <KeyHints hints={["back", slider ? "adjust" : "confirm", "select"]} />
          </group>
        )}
      </group>
    </Fade>
  );
}
