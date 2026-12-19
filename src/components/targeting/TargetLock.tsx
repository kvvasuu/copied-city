import { useKlipp } from "@pmndrs/klipp/react";
import type { OrbitFollowBodyThree } from "@pmndrs/klipp/three";
import { useFrame } from "@react-three/fiber";
import { radiansToDegrees } from "math";
import type { RefObject } from "react";
import { Position } from "../../ecs/traits";
import { characterStatus } from "../../player/characterStatus";
import { targetingActions } from "../../targeting/actions";
import { updateCandidate, updateLocked } from "../../targeting/systems";
import { world } from "../../world";
import useKeyPress from "../functional/useKeyPress";

/** `Q` locks on a target. The center of the orbit then stays behind the player, and `recentering` moves the camera there. */
export default function TargetLock({ orbitRef }: { orbitRef: RefObject<OrbitFollowBodyThree | null> }) {
  const klipp = useKlipp();

  useFrame(({ camera }) => updateCandidate(world, camera, klipp.obstacles), { fps: 5 });

  useFrame(() => {
    const target = updateLocked(world)?.get(Position);
    if (!target || !orbitRef.current) return;
    const { x, z } = characterStatus.position;
    orbitRef.current.horizontal.center = radiansToDegrees(Math.atan2(target.x - x, z - target.z));
  });

  useKeyPress("KeyQ", () => targetingActions(world).toggle());

  return null;
}
