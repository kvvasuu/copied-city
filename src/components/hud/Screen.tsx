import { useState, type ReactNode } from "react";
import Fade from "../world-ui/Fade";
import ButtonList, { getListHeight, type ListedButton } from "./ButtonList";
import { HUD_HEIGHT, useHalfWidth } from "./units";

/** From the corners of the screen. */
const BUTTONS_MARGIN = 160;
const CORNER_MARGIN = 35;

interface ScreenProps {
  visible: boolean;
  /** Whether the buttons work. */
  enabled?: boolean;
  /** In the bottom left corner. */
  buttons?: ListedButton[];
  /** Stands on the bottom right corner. */
  corner?: ReactNode;
  /** Goes up from as far from the bottom right corner as the buttons are from theirs. */
  aside?: ReactNode;
  /** Goes around the middle of the screen. */
  children?: ReactNode;
}

/** A menu over the picture of the game. */
export default function Screen({ visible, enabled = visible, buttons, corner, aside, children }: ScreenProps) {
  const halfWidth = useHalfWidth();
  const [chosen, setChosen] = useState(0);
  const bottom = -HUD_HEIGHT / 2;

  return (
    <Fade visible={visible}>
      {children}
      {buttons && (
        <group position={[BUTTONS_MARGIN - halfWidth, bottom + BUTTONS_MARGIN + getListHeight(buttons.length), 0]}>
          <ButtonList buttons={buttons} enabled={enabled} chosen={chosen} onChoose={setChosen} />
        </group>
      )}
      <group position={[halfWidth - BUTTONS_MARGIN, bottom + BUTTONS_MARGIN, 0]}>{aside}</group>
      <group position={[halfWidth - CORNER_MARGIN, bottom + CORNER_MARGIN, 0]}>{corner}</group>
    </Fade>
  );
}
