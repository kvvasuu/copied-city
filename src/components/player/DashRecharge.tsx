import { useFrame } from "@react-three/fiber";
import { useState } from "react";
import { atan, length, max, mix, positionGeometry, step, uniform, vec2 } from "three/tsl";
import { afterSeconds, gameTime } from "../../gameClock";
import { characterStatus } from "../../player/characterStatus";
import { useStatusStore } from "../../stores/statusStore";
import Billboard from "../world-ui/Billboard";
import Fade from "../world-ui/Fade";
import ScreenCenter from "../world-ui/ScreenCenter";
import Shape from "../world-ui/Shape";
import { coverage } from "../world-ui/shapes";
import { BROWN } from "../world-ui/theme";
import { getDashRecharge } from "./CharacterController";

const RADIUS = 190;
const THICKNESS = 6;
/** From the middle to each end, in radians. */
const SPREAD = 0.5;

/** The plane covers only the arc, which goes around the origin. */
const left = RADIUS * Math.cos(SPREAD);
const x = (left + RADIUS) / 2;
const width = RADIUS - left + THICKNESS + 2;
const height = 2 * RADIUS * Math.sin(SPREAD) + THICKNESS + 2;

const dashedAt = uniform(0);
const recharge = uniform(1);
const recharged = gameTime.sub(dashedAt).div(recharge);

const point = positionGeometry.xy.add(vec2(x, 0));
const angle = atan(point.y, point.x);
const band = length(point)
  .sub(RADIUS)
  .abs()
  .sub(THICKNESS / 2);
const toEnd = angle.abs().sub(SPREAD).mul(RADIUS);
const filled = step(angle.div(2 * SPREAD).add(0.5), recharged);
const opacityNode = coverage(max(band, toEnd)).mul(mix(0.15, 0.7, filled));

function Arc() {
  return <Shape width={width} height={height} color={BROWN} opacityNode={opacityNode} position={[x, 0, 0]} />;
}

/** An arc that fills up until the player can dash again. Next to the pod, or to the crosshair in first person. */
export default function DashRecharge() {
  const [recharging, setRecharging] = useState(false);
  const playerHidden = useStatusStore((state) => state.playerHidden);
  const visible = useStatusStore((state) => state.gameStarted) && recharging;

  useFrame(
    () => {
      if (recharging && characterStatus.dashReset) {
        // Full at once, also while it fades out
        dashedAt.value = -1e6;
        setRecharging(false);
      }
      if (!characterStatus.dashed) return;
      const now = gameTime.value;
      dashedAt.value = now;
      recharge.value = getDashRecharge();
      setRecharging(true);
      // The next dash can come a frame before this
      afterSeconds(recharge.value, () => {
        if (dashedAt.value === now) setRecharging(false);
      });
    },
    // In each step of the character controller
    { phase: "physics", after: "character" },
  );

  return (
    <>
      <Fade visible={visible && !playerHidden}>
        <Billboard from={1.1}>
          <Arc />
        </Billboard>
      </Fade>

      <ScreenCenter>
        <Fade visible={visible && playerHidden}>
          <Billboard screenSpace from={1.1}>
            <group scale={0.7}>
              <Arc />
            </group>
          </Billboard>
        </Fade>
      </ScreenCenter>
    </>
  );
}
