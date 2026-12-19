import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Skeleton, SkinnedMesh } from "three";
import { interleavedGradientNoise, positionView, screenCoordinate, smoothstep, uniform } from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { characterStatus } from "../../player/characterStatus";
import { useStatusStore } from "../../stores/statusStore";

const COUNT = 4;
/** In seconds. */
const INTERVAL = 0.07;
const DURATION = 0.4;
const OPACITY = 0.35;

/** A flat silhouette that turns into grain as `userData.age` goes from 0 to 1. */
function createGhostMaterial() {
  const age = uniform(1).onObjectUpdate(({ object }) => object?.userData.age);
  // The camera flies through the ones left by a dash forward
  const clearance = smoothstep(0.5, 1.5, positionView.z.negate());
  // Transparent only to stay out of the pass that the ambient occlusion comes from
  const material = new MeshBasicNodeMaterial({ color: "#888377", transparent: true });
  material.maskNode = age
    .oneMinus()
    .mul(clearance)
    .mul(OPACITY)
    .greaterThan(interleavedGradientNoise(screenCoordinate.xy));
  return material;
}

const ghostMaterial = createGhostMaterial();

/** Keeps the pose written to its `boneMatrices`. */
class FrozenSkeleton extends Skeleton {
  update() {}
}

function createGhosts({ geometry, skeleton, bindMatrix }: SkinnedMesh) {
  return Array.from({ length: COUNT }, () => {
    const ghost = new SkinnedMesh(geometry, ghostMaterial);
    ghost.bind(new FrozenSkeleton(skeleton.bones, skeleton.boneInverses), bindMatrix);
    ghost.frustumCulled = false;
    ghost.visible = false;
    ghost.userData.age = 1;
    return ghost;
  });
}

/** Silhouettes of the pod that a dash leaves behind. Only their bones place them, so they stay put inside a moving parent. */
export default function Afterimages({ pod }: { pod: SkinnedMesh }) {
  const ghosts = useMemo(() => createGhosts(pod), [pod]);
  const left = useRef(0);
  const wait = useRef(0);
  const run = useStatusStore((state) => state.run);

  useEffect(() => {
    left.current = 0;
    for (const ghost of ghosts) ghost.visible = false;
  }, [ghosts, run]);

  useFrame(
    () => {
      if (!characterStatus.dashed) return;
      left.current = COUNT;
      wait.current = 0;
    },
    // In each step of the character controller
    { phase: "physics", after: "character" },
  );

  useFrame(({ delta }) => {
    for (const ghost of ghosts) {
      if (!ghost.visible) continue;
      ghost.userData.age += delta / DURATION;
      ghost.visible = ghost.userData.age < 1;
    }

    wait.current -= delta;
    if (left.current === 0 || wait.current > 0) return;
    wait.current = INTERVAL;
    const ghost = ghosts[--left.current];
    // As drawn in the last frame
    ghost.skeleton.boneMatrices!.set(pod.skeleton.boneMatrices!);
    ghost.userData.age = 0;
    ghost.visible = true;
  });

  return ghosts.map((ghost) => <primitive key={ghost.uuid} object={ghost} />);
}
