import { BlendCurves, BlendHints } from "@pmndrs/klipp";
import { Aim, Body, Extension, Noise, VirtualCamera } from "@pmndrs/klipp/react";
import type { OrbitFollowBodyThree } from "@pmndrs/klipp/three";
import { useFrame, useThree } from "@react-three/fiber";
import { useTrait } from "koota/react";
import { degreesToRadians, deltaAngle, radiansToDegrees, remapClamp } from "math";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Vector3, type Camera, type Vector3Like, type Vector3Tuple } from "three";
import { gameTime } from "../../gameClock";
import { useSettingsStore } from "../../stores/settingsStore";
import { LEAVE_TIME } from "../../victory/config";
import { Victory } from "../../victory/traits";
import { world } from "../../world";
import { characterStatus } from "../player/characterStatus";
import { TOWER_POSITION } from "../scene/static-models/TowerNode";

const [x, , z] = TOWER_POSITION;

interface Shot {
  target: Vector3Tuple;
  /** In meters. */
  radius: number;
  /** Over the target, in degrees. */
  elevation: number;
  /** Around the tower, in degrees per second. */
  speed: number;
  fov: number;
}

/** Close to the ground, while the tower gathers light. */
const CHARGING: Shot = { target: [x, 4.5, z], radius: 8, elevation: -10, speed: 45, fov: 68 };
/** The burst pushes the camera back. It looks over the middle of the tower, so that the text has place above it. */
const SAVED: Shot = { target: [x, 7.3, z], radius: 12, elevation: 4, speed: 10, fov: 80 };

/** How long the camera takes from one shot to the other, as damping. */
const DAMPING = 0.5;

const ahead = new Vector3();

/** Where something is around the tower, in radians from the z axis to the x axis. An orbit counts the other way. */
const getSide = (position: Vector3Like) => Math.atan2(position.x - x, position.z - z);

/** 1 or -1, the way around the tower that goes on with the turn of the camera to it. */
function findWay(camera: Camera) {
  camera.getWorldDirection(ahead);
  const turn = deltaAngle(Math.atan2(ahead.x, ahead.z), getSide(camera.position) + Math.PI);
  return turn > 0 ? -1 : 1;
}

/**
 * Turns the orbit to the side of the player while the camera blends back to them. Without it the blend would go through the
 * tower. In step with the blend, so both look like one move.
 */
function useWayBack(active: boolean) {
  const orbit = useRef<OrbitFollowBodyThree>(null);
  const way = useRef({ from: 0, turn: 0 });

  useLayoutEffect(() => {
    if (!active || !orbit.current) return;
    const from = orbit.current.horizontal.value;
    const turn = radiansToDegrees(deltaAngle(degreesToRadians(from), -getSide(characterStatus.position)));
    way.current = { from, turn };
  }, [active]);

  useFrame(() => {
    if (!active || !orbit.current) return;
    const { leftAt } = world.get(Victory)!;
    const { from, turn } = way.current;
    const progress = remapClamp(gameTime.value, leftAt, leftAt + LEAVE_TIME, 0, 1);
    orbit.current.horizontal.setValue(from + turn * BlendCurves.easeInOut(progress));
  });

  return orbit;
}

/** Goes around the saved tower, from the side the camera is already on. There is nothing in its way this close. */
export default function TowerVictory() {
  const { stage } = useTrait(world, Victory)!;
  const shake = useSettingsStore((state) => state.shake);
  const leaving = stage === "leaving";
  const { target, radius, elevation, speed, fov } = stage === "saved" || leaving ? SAVED : CHARGING;
  const orbit = useWayBack(leaving);

  const active = stage === "charging" || stage === "saved";
  const camera = useThree((state) => state.camera);
  const way = useMemo(() => (active ? findWay(camera) : 1), [active, camera]);

  return (
    <VirtualCamera
      name="victory"
      active={active}
      priority={6}
      // The player mostly has the tower behind, and a turn that keeps both in view would jerk
      hints={BlendHints.inheritPosition | BlendHints.ignoreTarget}
    >
      <Body.OrbitFollow
        ref={orbit}
        target={target}
        radius={radius}
        damping={DAMPING}
        horizontal={{ autoMove: { enabled: !leaving, speed: way * speed, wait: 0, time: 2 }, damping: DAMPING }}
        vertical={{ center: elevation, recentering: { enabled: true, wait: 0, time: DAMPING } }}
        radial={{ damping: DAMPING }}
      />
      <Aim.HardLookAt lookAt="body" />
      <Extension.Lens fov={fov} fovDamping={DAMPING} />
      <Noise.ImpulseListener
        gain={shake}
        shake={{ positionAmplitude: [0.08, 0.08, 0.08], rotationAmplitude: [3, 2, 4], frequencyGain: 9 }}
      />
    </VirtualCamera>
  );
}
