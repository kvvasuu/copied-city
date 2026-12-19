import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type { Group } from "three";

/** Keeps its children in the middle of the screen, a meter in front of the camera. */
export default function ScreenCenter({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);

  useFrame(
    ({ camera }) => {
      const group = ref.current;
      if (!group?.parent) return;
      group.position.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
      group.parent.worldToLocal(group.position);
    },
    // Between the camera and `Billboard`
    { after: "update" },
  );

  return <group ref={ref}>{children}</group>;
}
