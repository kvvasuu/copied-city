import { useAnimations, useGLTF } from "@react-three/drei";
import { degreesToRadians } from "math";
import { useEffect, useMemo, useRef, type JSX } from "react";
import { Group, SkinnedMesh, type Material, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { bool, cameraPosition, interleavedGradientNoise, screenCoordinate, smoothstep, uniform } from "three/tsl";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { useStatusStore } from "../../stores/statusStore";
import Afterimages from "./Afterimages";
import { characterStatus } from "../../player/characterStatus";
import Manual from "./Manual";
import usePodMotion from "./usePodMotion";

useGLTF.preload(`${import.meta.env.BASE_URL}models/pod.glb`);

function dissolveNearCamera(material: Material) {
  const dissolving = new MeshStandardNodeMaterial().copy(material);
  const distance = cameraPosition.distance(uniform(characterStatus.renderPosition));
  const visibility = smoothstep(0.5, 0.9, distance);
  dissolving.maskNode = visibility.greaterThan(interleavedGradientNoise(screenCoordinate.xy));
  dissolving.maskShadowNode = bool(true);
  return dissolving;
}

/** Makes one mesh of the parts of the model, as they share a material and bones. */
function createPod(scene: Object3D) {
  const armature = SkeletonUtils.clone(scene).getObjectByName("Armature")!;
  const parts: SkinnedMesh[] = [];
  armature.traverse((child) => {
    if (child instanceof SkinnedMesh) parts.push(child);
  });
  for (const part of parts) part.removeFromParent();

  const [{ material, skeleton, bindMatrix }] = parts;
  const geometry = mergeGeometries(parts.map((part) => part.geometry));
  const mesh = new SkinnedMesh(geometry, dissolveNearCamera(material as Material));
  mesh.bind(skeleton, bindMatrix);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  armature.add(mesh);
  return { armature, mesh };
}

export default function Pod(props: JSX.IntrinsicElements["group"]) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/pod.glb`);
  const { armature, mesh } = useMemo(() => createPod(scene), [scene]);

  const { actions, mixer } = useAnimations(animations, group);
  usePodMotion(group, armature, mixer);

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
      <primitive object={armature} scale={0.16} />
      <Afterimages pod={mesh} />
      <Manual />
    </group>
  );
}
