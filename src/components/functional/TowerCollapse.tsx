import { BlendHints } from "@pmndrs/klipp";
import { Aim, Body, Extension, Noise, VirtualCamera } from "@pmndrs/klipp/react";
import type { Vector3Tuple } from "three";
import { useSettingsStore } from "../../stores/settingsStore";
import { NEVER } from "../scene/interactive/eventProgress";
import { TOWER_POSITION } from "../scene/static-models/TowerNode";
import useTowerLostAt from "../scene/static-models/useTowerLostAt";

const [x, , z] = TOWER_POSITION;
const TARGET: Vector3Tuple = [x, 4, z];
/** Around the tower, in degrees per second. */
const MOVE = { enabled: true, speed: 7, wait: 0 };

/** Shows how the tower falls apart, from the side the camera is already on. */
export default function TowerCollapse() {
  const lost = useTowerLostAt() !== NEVER;
  const shake = useSettingsStore((state) => state.shake);

  return (
    <VirtualCamera
      name="collapse"
      active={lost}
      priority={6}
      // The player mostly has the tower behind, and a turn that keeps both in view would jerk
      hints={BlendHints.inheritPosition | BlendHints.ignoreTarget}
    >
      <Body.OrbitFollow target={TARGET} radius={11} horizontal={{ autoMove: MOVE }} vertical={{ range: [4, 14] }} />
      <Aim.HardLookAt target={TARGET} />
      {/* Not behind a building. The tower itself is closer to the target than that. */}
      <Extension.Deoccluder minimumDistanceFromTarget={4} />
      <Noise.ImpulseListener
        gain={shake}
        shake={{ positionAmplitude: [0.08, 0.08, 0.08], rotationAmplitude: [3, 2, 4], frequencyGain: 9 }}
      />
    </VirtualCamera>
  );
}
