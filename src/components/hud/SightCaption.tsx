import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import type { Sight } from "../../types";
import Fade from "../world-ui/Fade";
import Label from "../world-ui/Label";
import { CREAM } from "../world-ui/theme";
import { BAR_HEIGHT } from "./screenEffects";
import { useHalfSize } from "./units";

interface Caption {
  sight: Sight;
  lines: string[];
  size: number;
  letterSpacing: number;
}

const CAPTIONS: Caption[] = [
  { sight: "tower", lines: ["Defend the tower"], size: 34, letterSpacing: 3 },
  {
    sight: "fallenPod",
    lines: ["No signal. Someone has already tried.", 'Last entry: "Wave 8. Something big is coming down."'],
    size: 27,
    letterSpacing: 2,
  },
];

/** As a part of the size. */
const LINE_HEIGHT = 1.4;

/** What the player has to do or know, in the lower bar while a camera shows what it is about. */
export default function SightCaption() {
  const shown = useCameraStore((state) => state.sight);
  const paused = useStatusStore((state) => state.paused);
  const { halfHeight } = useHalfSize();
  const barMiddle = (BAR_HEIGHT - 1) * halfHeight;

  return CAPTIONS.map(({ sight, lines, size, letterSpacing }) => (
    <Fade key={sight} visible={sight === shown && !paused}>
      {lines.map((line, i) => (
        <Label
          key={line}
          size={size}
          letterSpacing={letterSpacing}
          color={CREAM}
          position={[0, barMiddle + ((lines.length - 1) / 2 - i) * size * LINE_HEIGHT, 0]}
          shadow
        >
          {line}
        </Label>
      ))}
    </Fade>
  ));
}
