import { BlendHints } from "@pmndrs/klipp";
import { Aim, Body, Extension, useWhileOnScreen, VirtualCamera } from "@pmndrs/klipp/react";
import type { Vector3Tuple } from "three";
import { fallenPodActions } from "../../fallenPod/actions";
import { READ_TIME } from "../../fallenPod/config";
import { afterSeconds } from "../../gameClock";
import { useCameraStore } from "../../stores/cameraStore";
import { world } from "../../world";

/** The middle of the body, as it lies there. */
const TARGET: Vector3Tuple = [57.7, 0.56, -11.12];
/** From between the columns and slowly closer. It doesn't get to the end before the shot is over. */
const WAY: Vector3Tuple[] = [
  [56, 1.25, -11.85],
  [56.55, 0.85, -11.62],
];
const DOLLY = { method: "duration", from: 0, to: 1, duration: READ_TIME + 3 } as const;

/** Goes back to the player once there was time to read. `E` does it before. */
function ReadTime() {
  useWhileOnScreen(() => afterSeconds(READ_TIME, () => fallenPodActions(world).leave()), { blendThreshold: 0.9 });
  return null;
}

/** Shows the fallen pod from up close. */
export default function FallenPodShot() {
  const active = useCameraStore((state) => state.sight === "fallenPod");

  return (
    <VirtualCamera name="fallen-pod" active={active} priority={5} hints={BlendHints.ignoreTarget}>
      <Body.SplineDolly spline={WAY} automaticDolly={DOLLY} />
      <Aim.HardLookAt target={TARGET} />
      <Extension.Lens fov={42} />
      <ReadTime />
    </VirtualCamera>
  );
}
