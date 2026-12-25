import { BlendHints } from "@pmndrs/klipp";
import { Aim, Body, Extension, InputController, Noise, VirtualCamera } from "@pmndrs/klipp/react";
import type { OrbitFollowBodyThree, PanTiltAimThree } from "@pmndrs/klipp/three";
import { useFrame, useThree } from "@react-three/fiber";
import { useQueryFirst } from "koota/react";
import { radiansToDegrees } from "math";
import { spring } from "math/time";
import { useMemo, useRef, useState } from "react";
import { Position } from "../../ecs/traits";
import { characterStatus, STARTS } from "../../player/characterStatus";
import { useCameraStore } from "../../stores/cameraStore";
import { useMainStore } from "../../stores/mainStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useStatusStore } from "../../stores/statusStore";
import { IsLocked, Lockable } from "../../targeting/traits";
import TargetLock from "../targeting/TargetLock";
import BossIntro from "./BossIntro";
import CameraInput from "./CameraInput";
import FallenPodShot from "./FallenPodShot";
import ImpactImpulse from "./ImpactImpulse";
import PlayerControls from "./PlayerControls";
import PlayerLens from "./PlayerLens";
import PointerDriftPiece from "./PointerDrift";
import TowerCollapse from "./TowerCollapse";
import TowerIntro from "./TowerIntro";
import TowerVictory from "./TowerVictory";

/** Mouse look of each player camera. Also on the right button, which takes over the mouse while it is held to zoom. */
const FOLLOW_LOOK = { axes: { x: "horizontal", y: "vertical" }, gain: 0.25, zoomAxis: "zoom" };
const FIRST_PERSON_LOOK = { axes: { x: "pan", y: "tilt" }, gain: 0.15, zoomAxis: "zoom" };
/** A finger has less room than a mouse. `useThumbs` keeps the ones that move the player or press a button. */
const TOUCH_LOOK = { axes: { x: "horizontal", y: "vertical" }, gain: 0.4 };

/** How far the follow camera starts, as the natural log of a multiple of its orbits. The wheel goes from half to twice. */
const DEFAULT_ZOOM = Math.log(1.3);

/**
 * Of the screen, as its width by its height. On a narrower one, like an upright phone, the view gets wider to show as much
 * to the sides. In a cutscene that has to be more.
 */
const MIN_ASPECT = 0.62;
const MIN_CINEMATIC_ASPECT = 1;
const WIDEN_TIME = 0.15;
/** From the player to the camera, in meters. It is over the shoulder, but on an upright phone there is no room for that. */
const SHOULDER = 0.3;
/** How long the follow camera takes to catch up with the player, in seconds. The sides of an upright phone are close. */
const CATCH_UP_TIME = 0.1;
const UPRIGHT_CATCH_UP_TIME = 0.05;

/** `look` with the sensitivity from the settings. */
function useLook<T extends { gain: number }>(look: T) {
  const sensitivity = useSettingsStore((state) => state.sensitivity);
  return useMemo(() => ({ ...look, gain: look.gain * sensitivity }), [look, sensitivity]);
}

/** Keeps the shots of all the cameras wide enough. */
function useMinAspect() {
  const [zoom] = useState(() => spring.create(1));

  useFrame(({ camera, size, delta }) => {
    const minAspect = useCameraStore.getState().cinematicMode ? MIN_CINEMATIC_ASPECT : MIN_ASPECT;
    const target = Math.min(size.width / size.height / minAspect, 1);
    if (zoom.value === target) return;
    // Klipp sets the lens and leaves the zoom alone
    camera.zoom = spring.damp(zoom, target, WIDEN_TIME, delta).value;
    camera.updateProjectionMatrix();
  });
}

/** Where the menu shows the player, and how far that is from the middle of the screen, also of an upright phone. */
const MENU_TARGET = STARTS.road.position;
const MENU_PLACE: [number, number] = [0.2, 0];
const UPRIGHT_MENU_PLACE: [number, number] = [0.08, 0.2];

/** Goes inside the `<Klipp>` in App, which also holds the city's `<MeshObstacles>`. */
export function CameraController() {
  const run = useStatusStore((state) => state.run);
  useMinAspect();
  return <Cameras key={run} />;
}

function Cameras() {
  const gameStarted = useStatusStore((state) => state.gameStarted);
  const start = useStatusStore((state) => state.start);
  const cameraTarget = useCameraStore((state) => state.cameraTarget);
  const view = useCameraStore((state) => state.view);
  const terrain = useMainStore((state) => state.terrain);
  const shake = useSettingsStore((state) => state.shake);
  const followLook = useLook(FOLLOW_LOOK);
  const firstPersonLook = useLook(FIRST_PERSON_LOOK);
  const touchLook = useLook(TOUCH_LOOK);
  const isPortrait = useThree(({ size }) => size.width < size.height);

  const orbitRef = useRef<OrbitFollowBodyThree>(null);
  const panTiltRef = useRef<PanTiltAimThree>(null);

  const locked = useQueryFirst(IsLocked);
  const recentering = { enabled: !!locked, wait: 0, time: 0.3 };
  // The way the player faces, for the orbit and for the pan
  const startAngle = 180 - radiansToDegrees(STARTS[start].rotationY);

  return (
    <>
      <VirtualCamera name="start" active={!gameStarted} priority={100} hints={BlendHints.sphericalPosition}>
        <Body.Follow target={MENU_TARGET} offset={[-1, 0, 1]} bindingMode="worldSpace" />
        <Aim.HardLookAt target={MENU_TARGET} />
        <Extension.GroupFraming
          members={[{ target: MENU_TARGET, radius: 0.5 }]}
          padding={0.1}
          screenPosition={isPortrait ? UPRIGHT_MENU_PLACE : MENU_PLACE}
          fitMode="rigid"
        />
        <PointerDriftPiece />
      </VirtualCamera>

      <VirtualCamera name="follow" active priority={2}>
        <Body.OrbitFollow
          ref={orbitRef}
          target={characterStatus.position}
          orbits={{
            top: { height: 2, radius: 3 },
            center: { height: 0.4, radius: 1.5 },
            bottom: { height: -1, radius: 0.8 },
          }}
          damping={isPortrait ? UPRIGHT_CATCH_UP_TIME : CATCH_UP_TIME}
          orbitStyle="threeRing"
          horizontal={{ center: startAngle, damping: 0.05, recentering }}
          vertical={{ damping: 0.05, recentering }}
          recenteringTarget="axisCenter"
          radial={{ center: DEFAULT_ZOOM, damping: 0.2 }}
        />
        <InputController
          mouseButtons={{ left: followLook, right: followLook }}
          touches={{ one: touchLook }}
          suppressContextMenu
          blendThreshold={0.7}
          enabled={!locked}
        />
        {/* On its own, as it works while locked too */}
        <InputController
          pinch={{ axis: "radial", invert: true }}
          wheel={{ axis: "radial", gain: 0.003, invert: true }}
          blendThreshold={0.7}
        />
        <Aim.RotationComposer
          target={locked?.get(Position)}
          targetOffset={[0, (locked?.get(Lockable)?.height ?? 0) / 2, 0]}
          lookAt={locked ? "target" : "body"}
          damping={0.3}
        />
        <Extension.Decollider
          decollision={{
            minimumDistanceFromTarget: 0,
            enabled: true,
            damping: 0.4,
            smoothingTime: 0.2,
          }}
          terrainResolution={{
            enabled: true,
            damping: 0.4,
            maximumRaycast: 5,
          }}
          terrain={terrain?.current}
        />
        <Extension.CameraOffset offset={[isPortrait ? 0 : SHOULDER, 0.4, 0]} />

        <PlayerLens fov={gameStarted ? 80 : 75} dashFov={100} fovDamping={0.3} />
        <Noise.ImpulseListener gain={shake} shake={{ rotationAmplitude: [3, 1, 3], frequencyGain: 8 }} />
        <PlayerControls blendThreshold={0.6} />
      </VirtualCamera>

      <VirtualCamera name="first-person" active={view === "firstPerson"} priority={3} hints={BlendHints.ignoreTarget}>
        <Body.HardLockToTarget target={characterStatus.renderPosition} />
        <Aim.PanTilt ref={panTiltRef} pan={{ center: startAngle }} tilt={{ range: [-85, 85] }} />
        <InputController
          mouseButtons={{ left: firstPersonLook, right: firstPersonLook }}
          touches={{ one: firstPersonLook }}
          suppressContextMenu
          blendThreshold={0.2}
        />
        <PlayerLens />
        <Noise.ImpulseListener gain={shake} shake={{ rotationAmplitude: [5, 2, 5], frequencyGain: 8 }} />
        <PlayerControls blendThreshold={0.2} />
        <VirtualCamera.WhileOnScreen
          blendThreshold={0.85}
          onEnter={() => useStatusStore.setState({ playerHidden: true })}
          onLeave={() => useStatusStore.setState({ playerHidden: false })}
        />
        <Extension.CameraOffset offset={[0, 0.3, 0]} />
      </VirtualCamera>

      {/* Goes up to the target from the side the camera is already on */}
      <VirtualCamera name="target" active={!!cameraTarget} priority={5} hints={BlendHints.inheritPosition}>
        <Body.OrbitFollow target={cameraTarget} radius={0.95} vertical={{ range: [3, 10] }} />
        <Aim.HardLookAt target={cameraTarget} />
        {/* Past the player, who can stand in between */}
        <Extension.CameraOffset offset={[0.65, 0, 0]} preserveComposition />
        <Noise.ImpulseListener
          gain={shake}
          shake={{ positionAmplitude: [0.05, 0.05, 0.05], rotationAmplitude: [8, 5, 10], frequencyGain: 10 }}
        />
      </VirtualCamera>

      <FallenPodShot />
      <TowerIntro />
      <TowerCollapse />
      <TowerVictory />
      <BossIntro orbitRef={orbitRef} panTiltRef={panTiltRef} />

      <CameraInput orbitRef={orbitRef} panTiltRef={panTiltRef} />
      <TargetLock orbitRef={orbitRef} />
      <ImpactImpulse />
    </>
  );
}
