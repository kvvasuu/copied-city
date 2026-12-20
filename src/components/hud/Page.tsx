import { useEffect, useState, type ReactNode } from "react";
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
export const CONTENT_TOP = 264;

const TITLE = { size: 54, letterSpacing: 11.5, anchor: "left" } as const;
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

/** A page of the main menu and of the pause: a title, buttons on the left, and a strip that says what the chosen one does. */
export default function Page({ name, title, buttons = [], wide, children }: PageProps) {
  const visible = useStatusStore((state) => state.page === name);
  const { halfWidth, halfHeight } = useHalfSize();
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
        <Label {...TITLE} color={TITLE_SHADOW} position={[76, -125, 0]}>
          {title}
        </Label>
        <Label {...TITLE} color={BROWN} position={[67, -116, 0]}>
          {title}
        </Label>

        <group position={[LIST_LEFT, -CONTENT_TOP, 0]}>
          <ButtonList buttons={list} enabled={visible} chosen={chosen} onChoose={setChosen} wide={wide} onPaper />
        </group>
        {children}

        {hint && (
          <Label size={26} letterSpacing={1.5} color={BROWN} anchor="left" position={[118, stripY, 0]}>
            {hint}
          </Label>
        )}
        <group position={[2 * halfWidth - HINTS_RIGHT, stripY, 0]}>
          <KeyHints hints={["back", slider ? "adjust" : "confirm", "select"]} />
        </group>
      </group>
    </Fade>
  );
}
