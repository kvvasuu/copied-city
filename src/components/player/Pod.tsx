import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { degreesToRadians } from "math";
import { spring } from "math/time";
import { useEffect, useMemo, useRef, useState, type JSX } from "react";
import type { Group, Material } from "three";
import { bool, cameraPosition, interleavedGradientNoise, screenCoordinate, smoothstep, uniform } from "three/tsl";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { characterStatus } from "../../player/characterStatus";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { GLTF_OPTIONS } from "../loading/gltfOptions";
import Afterimages from "./Afterimages";
import createPod from "./createPod";
import Manual from "./Manual";
import usePodMotion from "./usePodMotion";

useGLTF.preload(`${import.meta.env.BASE_URL}models/pod.glb`, GLTF_OPTIONS);

const FADE_TIME = 0.15;

/** 0 while a camera looks at something that the player can be in front of. */
const presence = uniform(1);

function dissolveNearCamera(material: Material) {
  const dissolving = new MeshStandardNodeMaterial().copy(material);
  const distance = cameraPosition.distance(uniform(characterStatus.renderPosition));
  const visibility = smoothstep(0.5, 0.9, distance).mul(presence);
  dissolving.maskNode = visibility.greaterThan(interleavedGradientNoise(screenCoordinate.xy));
  dissolving.maskShadowNode = bool(true);
  return dissolving;
}

export default function Pod(props: JSX.IntrinsicElements["group"]) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/pod.glb`, GLTF_OPTIONS);
  const { armature, mesh } = useMemo(() => createPod(scene, dissolveNearCamera), [scene]);

  const { actions, mixer } = useAnimations(animations, group);
  usePodMotion(group, armature, mixer);

  const [shown] = useState(() => spring.create(1));
  useFrame(({ delta }) => {
    const inTheWay = useCameraStore.getState().sight === "fallenPod";
    presence.value = spring.damp(shown, inTheWay ? 0 : 1, FADE_TIME, delta).value;
  });

  const gameStarted = useStatusStore((state) => state.gameStarted);
  const sceneRendered = useStatusStore((state) => state.sceneRendered);

  useEffect(() => {
    if (!actions || !sceneRendered) return;

    const currentAction = gameStarted ? "hover" : "hello";

    if (actions?.[currentAction]) {
      actions[currentAction].reset().fadeIn(0.5).play();
    }

    return () => {
      if (actions?.[currentAction]) {
        actions[currentAction].fadeOut(0.5);
      }
    };
  }, [gameStarted, actions, sceneRendered]);

  return (
    <group ref={group} {...props} dispose={null} rotation={[0, degreesToRadians(-90), 0, "XZY"]}>
      <primitive object={armature} />
      <Afterimages pod={mesh} />
      <Manual />
    </group>
  );
}
