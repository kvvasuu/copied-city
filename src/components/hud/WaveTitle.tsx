import { useTrait } from "koota/react";
import { useEffect, useRef, useState } from "react";
import { positionGeometry, uniform, vec2 } from "three/tsl";
import { afterSeconds, gameTime } from "../../gameClock";
import { playSound } from "../../sound/sounds";
import { useStatusStore } from "../../stores/statusStore";
import { LAST_WAVE } from "../../victory/config";
import { BREAK_TIME } from "../../waves/config";
import { Wave } from "../../waves/traits";
import { world } from "../../world";
import Fade from "../world-ui/Fade";
import Shape from "../world-ui/Shape";
import { boxDistance } from "../world-ui/shapes";
import { CREAM } from "../world-ui/theme";
import Strip from "./Strip";
import Title from "./Title";
import { sharp, useHalfSize } from "./units";

/** Over the pod and the crosshair, as a part of the way from the middle of the screen to its top. */
const Y = 0.44;
const STRIP = { width: 760, height: 92 };
/** Of the full line, under the strip. */
const LINE = { width: 420, height: 3 };

/** When the line is gone, in seconds of the game. */
const lineEnd = uniform(0);
const left = lineEnd.sub(gameTime).div(BREAK_TIME).clamp(0, 1);
const line = sharp(boxDistance(positionGeometry.xy, vec2(left.mul(LINE.width / 2), LINE.height / 2)));

/** The number of the next wave, with a line that gets shorter until the first enemy comes. */
export default function WaveTitle() {
  const { number, startsAt } = useTrait(world, Wave)!;
  const paused = useStatusStore((state) => state.paused);
  const [coming, setComing] = useState(false);
  const visible = coming && !paused;
  const announced = useRef(Infinity);
  const { halfHeight } = useHalfSize();

  useEffect(() => {
    if (startsAt === Infinity) return;
    lineEnd.value = startsAt;
    setComing(true);
    const cancel = afterSeconds(startsAt - gameTime.value, () => setComing(false));
    return () => {
      cancel();
      setComing(false);
    };
  }, [startsAt]);

  useEffect(() => {
    // Only once for each wave, also when the player pauses the game under the title
    if (!visible || announced.current === startsAt) return;
    announced.current = startsAt;
    playSound("wave");
  }, [visible, startsAt]);

  return (
    <Fade visible={visible}>
      <group position-y={Y * halfHeight}>
        <Strip {...STRIP} />
        <Title color={CREAM}>{number === LAST_WAVE ? "FINAL WAVE" : `WAVE ${number}`}</Title>
        <Shape
          width={LINE.width + 4}
          height={LINE.height + 4}
          color={CREAM}
          opacityNode={line}
          position={[0, -STRIP.height / 2, 0]}
        />
      </group>
    </Fade>
  );
}
