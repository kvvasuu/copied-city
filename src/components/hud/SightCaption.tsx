import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import type { Sight } from "../../types";
import Fade from "../world-ui/Fade";
import Label from "../world-ui/Label";
import { CREAM } from "../world-ui/theme";
import { BAR_HEIGHT, MIN_BAR_HEIGHT } from "./screenEffects";
import { useHalfSize } from "./units";

interface Caption {
  sight: Sight;
  lines: string[];
  size: number;
  letterSpacing: number;
  /** Of the longest line, about. */
  width: number;
}

const CAPTIONS: Caption[] = [
  { sight: "tower", lines: ["Defend the tower"], size: 34, letterSpacing: 3, width: 330 },
  {
    sight: "fallenPod",
    lines: ["No signal. Someone has already tried.", 'Last entry: "Wave 8. Something big is coming down."'],
    size: 27,
    letterSpacing: 2,
    width: 780,
  },
];

/** As a part of the size. */
const LINE_HEIGHT = 1.4;
/** On each side of the screen. On a narrower one the text gets smaller to keep it free. */
const MARGIN = 24;

/** What the player has to do or know, in the lower bar while a camera shows what it is about. */
export default function SightCaption() {
  const shown = useCameraStore((state) => state.sight);
  const paused = useStatusStore((state) => state.paused);
  const { halfWidth, halfHeight } = useHalfSize();
  const barMiddle = Math.max(BAR_HEIGHT * halfHeight, MIN_BAR_HEIGHT / 2) - halfHeight;

  return CAPTIONS.map(({ sight, lines, size, letterSpacing, width }) => (
    <Fade key={sight} visible={sight === shown && !paused}>
      <group position-y={barMiddle} scale={Math.min((2 * (halfWidth - MARGIN)) / width, 1)}>
        {lines.map((line, i) => (
          <Label
            key={line}
            size={size}
            letterSpacing={letterSpacing}
            color={CREAM}
            position={[0, ((lines.length - 1) / 2 - i) * size * LINE_HEIGHT, 0]}
            shadow
          >
            {line}
          </Label>
        ))}
      </group>
    </Fade>
  ));
}
