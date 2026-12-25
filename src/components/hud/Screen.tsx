import { useState, type ReactNode } from "react";
import { IS_TOUCH } from "../../device";
import Fade from "../world-ui/Fade";
import ButtonList, { getListHeight, type ListedButton } from "./ButtonList";
import { useHalfSize } from "./units";

/** From the corners of the screen. A phone on its side has its camera there. */
const BUTTONS_MARGIN = { x: 160, y: 160 };
const PHONE_MARGIN = { x: 105, y: 44 };
const UPRIGHT_PHONE_MARGIN = { x: 34, y: 60 };
const CORNER_MARGIN = 35;
/** On a phone what stands there is next to the logo at the top, and not in the way of the buttons. */
const BY_LOGO = { x: 194, y: 105 };
/** From the buttons up to what stands over them on an upright phone. */
const ASIDE_GAP = 54;

interface ScreenProps {
  visible: boolean;
  /** Whether the buttons work. */
  enabled?: boolean;
  /** In the bottom left corner. */
  buttons?: ListedButton[];
  /** Stands on the bottom right corner. */
  corner?: ReactNode;
  /** Goes up from as far from the bottom right corner as the buttons are from theirs, or from over them. */
  aside?: ReactNode;
  /** Goes around the middle of the screen. */
  children?: ReactNode;
}

/** A menu over the picture of the game. */
export default function Screen({ visible, enabled = visible, buttons, corner, aside, children }: ScreenProps) {
  const { halfWidth, halfHeight, isPortrait } = useHalfSize();
  const [chosen, setChosen] = useState(0);
  const margin = IS_TOUCH ? (isPortrait ? UPRIGHT_PHONE_MARGIN : PHONE_MARGIN) : BUTTONS_MARGIN;
  const listHeight = getListHeight(buttons?.length ?? 0);
  const asideY = margin.y + (IS_TOUCH && isPortrait ? listHeight + ASIDE_GAP : 0);

  return (
    <Fade visible={visible}>
      {children}
      {buttons && (
        <group position={[margin.x - halfWidth, margin.y - halfHeight + listHeight, 0]}>
          <ButtonList buttons={buttons} enabled={enabled} chosen={chosen} onChoose={setChosen} />
        </group>
      )}
      <group position={[halfWidth - margin.x, asideY - halfHeight, 0]}>{aside}</group>
      <group
        position={
          IS_TOUCH
            ? [BY_LOGO.x - halfWidth, halfHeight - BY_LOGO.y, 0]
            : [halfWidth - CORNER_MARGIN, CORNER_MARGIN - halfHeight, 0]
        }
      >
        {corner}
      </group>
    </Fade>
  );
}
