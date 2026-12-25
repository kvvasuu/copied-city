import type { ReactNode } from "react";
import { abs, length, min, mod, positionGeometry } from "three/tsl";
import { IS_TOUCH } from "../../device";
import { useHalfSize } from "../hud/units";
import Billboard from "./Billboard";
import Box from "./Box";
import Fade from "./Fade";
import Label from "./Label";
import Shape from "./Shape";
import { coverage } from "./shapes";
import { BACK_LAYER, PAPER } from "./theme";

/** Bolder than elsewhere, as it is small and moves. */
const WEIGHT = 0.017;
const HEADER_HEIGHT = 18;
const BODY_HEIGHT = 58;
const MARGIN = 14;
/** From the pod to the right edge and to the middle. */
const RIGHT = -92;
const MIDDLE = 26;
/** From the pod up to the middle, on an upright phone that has no room next to it. Over what the player looks at. */
const HIGH_MIDDLE = 290;

/** Between the dots on the plate, in slanted rows. */
const DOTS_STEP = 9.5;

const toDot = abs(mod(positionGeometry.xy, DOTS_STEP).sub(DOTS_STEP / 2));
const dots = min(length(toDot), length(toDot.sub(DOTS_STEP / 2))).sub(1);
const dotsOpacity = coverage(dots).mul(0.16);

interface NoteProps {
  visible: boolean;
  width?: number;
  /** Starts at the left edge, in the middle of the height. */
  children: ReactNode;
}

/** What the pod tells the player, on its upper left. */
export default function Note({ visible, width = 264, children }: NoteProps) {
  const isOver = useHalfSize().isPortrait && IS_TOUCH;

  return (
    <Fade visible={visible} weight={WEIGHT}>
      <Billboard position={[0, 0.3, 0]} phoneScale={1.1}>
        <group position={isOver ? [0, HIGH_MIDDLE, 0] : [RIGHT - width / 2, MIDDLE, 0]}>
          <group position-y={BODY_HEIGHT / 2}>
            <Box width={width} height={HEADER_HEIGHT} color="#5c5248" />
            <Label size={14} letterSpacing={1.5} color={PAPER} anchor="left" position={[MARGIN - width / 2, 0, 0]}>
              MANUAL
            </Label>
          </group>
          <group position-y={-HEADER_HEIGHT / 2}>
            <Box width={width} height={BODY_HEIGHT} color="#6f695b" opacity={0.92} />
            <Shape
              width={width}
              height={BODY_HEIGHT}
              color={PAPER}
              opacityNode={dotsOpacity}
              renderOrder={BACK_LAYER}
            />
            <group position-x={MARGIN - width / 2}>{children}</group>
          </group>
        </group>
      </Billboard>
    </Fade>
  );
}
