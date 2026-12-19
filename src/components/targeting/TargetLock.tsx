import { useKlipp } from "@pmndrs/klipp/react";
import type { OrbitFollowBodyThree } from "@pmndrs/klipp/three";
import { useFrame } from "@react-three/fiber";
import { radiansToDegrees } from "math";
import type { RefObject } from "react";
import { Position } from "../../ecs/traits";
import useKeyPress from "../functional/useKeyPress";
import { characterStatus } from "../player/characterStatus";
import { toggleLock, updateCandidate, updateLocked } from "./targeting";

/** `Q` locks on a target. The center of the orbit then stays behind the player, and `recentering` moves the camera there. */
export default function TargetLock({ orbitRef }: { orbitRef: RefObject<OrbitFollowBodyThree | null> }) {
  const klipp = useKlipp();

  useFrame(({ camera }) => updateCandidate(camera, klipp.obstacles), { fps: 5 });

  useFrame(() => {
    const target = updateLocked()?.get(Position);
    if (!target || !orbitRef.current) return;
    const { x, z } = characterStatus.position;
    orbitRef.current.horizontal.center = radiansToDegrees(Math.atan2(target.x - x, z - target.z));
  });

  useKeyPress("KeyQ", toggleLock);

  return null;
}
