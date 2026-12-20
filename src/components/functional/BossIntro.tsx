import { BlendCurves } from "@pmndrs/klipp";
import { Aim, Body, Extension, Noise, SequencerCamera, VirtualCamera } from "@pmndrs/klipp/react";
import type { OrbitFollowBodyThree, PanTiltAimThree } from "@pmndrs/klipp/three";
import { useQueryFirst, useTrait } from "koota/react";
import { degreesToRadians, lerp, radiansToDegrees } from "math";
import { useEffect, type RefObject } from "react";
import type { Vector3Tuple } from "three";
import { INTRO, LANDING_PLACE } from "../../boss/config";
import { Boss } from "../../boss/traits";
import { LANDING_HEADING } from "../../boss/way";
import { Position } from "../../ecs/traits";
import { Landing } from "../../enemies/traits";
import { playerActions } from "../../player/actions";
import { characterStatus } from "../../player/characterStatus";
import { useCameraStore } from "../../stores/cameraStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { getReturns } from "../../waves/config";
import { Wave } from "../../waves/traits";
import { world } from "../../world";

const [x, , z] = LANDING_PLACE;
/** What the cameras look at once it stands there. */
const LOW: Vector3Tuple = [x, 1.9, z];
const HIGH: Vector3Tuple = [x, 2.2, z];

const cut = { curve: BlendCurves.linear, time: 0 };
const SHOTS = [
  { camera: "boss-fall", hold: INTRO.fall + INTRO.rest },
  { camera: "boss-front", hold: INTRO.front, blend: cut },
  { camera: "boss-side", hold: INTRO.side, blend: cut },
  { camera: "boss-far", hold: INTRO.pullBack + INTRO.far, blend: cut },
];
/** Once the player knows it. */
const SHORT_SHOTS = [SHOTS[0], SHOTS[3]];

/** A place around the boss: the angle from its front in degrees, and how far and how high it is in meters. */
type Place = [angle: number, distance: number, height: number];

/** A way around the boss from one place to another. It starts again each time its camera comes on screen. */
function createDolly(from: Place, to: Place, duration: number, curve = BlendCurves.linear) {
  const spline = [0, 0.25, 0.5, 0.75, 1].map((t): Vector3Tuple => {
    const [angle, distance, height] = from.map((value, i) => lerp(value, to[i], t));
    const side = LANDING_HEADING + degreesToRadians(angle);
    return [x + Math.sin(side) * distance, height, z + Math.cos(side) * distance];
  });
  return { spline, automaticDolly: { method: "duration" as const, from: 0, to: 1, duration, curve } };
}

const FRONT = createDolly([-30, 7.4, 0.8], [2, 6.4, 1.1], INTRO.front);
const SIDE = createDolly([-130, 5.4, 1.6], [-75, 5, 1.1], INTRO.side);
const FAR = createDolly([10, 5.5, 1.3], [-8, 14.5, 4.6], INTRO.pullBack, BlendCurves.cubicOut);

interface BossIntroProps {
  orbitRef: RefObject<OrbitFollowBodyThree | null>;
  panTiltRef: RefObject<PanTiltAimThree | null>;
}

/**
 * Comes down with the boss, shows it from the front and the side, and pulls back. Then the player sees it ahead.
 * The next times without the front and the side.
 */
export default function BossIntro({ orbitRef, panTiltRef }: BossIntroProps) {
  const boss = useQueryFirst(Boss, Landing);
  const shake = useSettingsStore((state) => state.shake);
  const isReturn = getReturns(useTrait(world, Wave)!.number) > 0;
  const falling = boss?.get(Position) ?? LANDING_PLACE;

  useEffect(() => {
    if (!boss) return;
    playerActions(world).watch();
    const { position } = characterStatus;
    const angle = -radiansToDegrees(Math.atan2(position.x - x, position.z - z));
    orbitRef.current?.horizontal.setValue(angle);
    orbitRef.current?.vertical.setValue(0);
    panTiltRef.current?.pan.setValue(angle);
    panTiltRef.current?.tilt.setValue(0);
    return () => useCameraStore.setState({ cinematicMode: false });
  }, [boss, orbitRef, panTiltRef]);

  return (
    <SequencerCamera name="boss" active={!!boss} priority={6} instructions={isReturn ? SHORT_SHOTS : SHOTS}>
      <VirtualCamera name="boss-fall">
        <Body.Follow target={falling} offset={[-3, 7.5, 4]} bindingMode="worldSpace" damping={0.12} />
        <Aim.HardLookAt target={falling} />
        <Extension.Lens fov={60} />
        <Noise.ImpulseListener
          gain={shake}
          shake={{ positionAmplitude: [0.08, 0.08, 0.08], rotationAmplitude: [3, 2, 4], frequencyGain: 9 }}
        />
      </VirtualCamera>

      <VirtualCamera name="boss-front">
        <Body.SplineDolly {...FRONT} />
        <Aim.HardLookAt target={LOW} />
        <Extension.Lens fov={50} />
      </VirtualCamera>

      <VirtualCamera name="boss-side">
        <Body.SplineDolly {...SIDE} />
        <Aim.HardLookAt target={LOW} />
        <Extension.Lens fov={55} />
      </VirtualCamera>

      <VirtualCamera name="boss-far">
        <Body.SplineDolly {...FAR} />
        <Aim.HardLookAt target={HIGH} />
        <Extension.Lens fov={65} />
      </VirtualCamera>
    </SequencerCamera>
  );
}
