import { useFrame } from "@react-three/fiber";
import { lerp } from "math";
import { useRef, type ReactNode } from "react";
import { Quaternion, Vector3, type Group, type Vector3Tuple } from "three";
import { useFade } from "./fadeContext";

/** Size of a pixel in the scene, in meters. */
const PIXEL_SIZE = 0.0025;

const rotation = new Quaternion();
const toGroup = new Vector3();
const ahead = new Vector3();

interface BillboardProps {
  position?: Vector3Tuple;
  /** Keeps the size on screen at any distance, so a unit is a pixel of the screen. */
  screenSpace?: boolean;
  /** Scale it fades in from and out to. */
  from?: number;
  children: ReactNode;
}

/** Turns its children to the camera. They are laid out in pixels. */
export default function Billboard({ position, screenSpace = false, from = 0.7, children }: BillboardProps) {
  const ref = useRef<Group>(null);
  const { opacity } = useFade();

  useFrame(
    ({ camera, size }) => {
      const group = ref.current;
      if (!group?.parent || opacity.value === 0) return;

      group.parent.getWorldQuaternion(rotation).invert();
      group.quaternion.multiplyQuaternions(rotation, camera.quaternion);

      let pixelSize = PIXEL_SIZE;
      if (screenSpace) {
        const depth = group.getWorldPosition(toGroup).sub(camera.position).dot(camera.getWorldDirection(ahead));
        // This element is 1 / tan(fov / 2), with the zoom
        pixelSize = (2 * depth) / (camera.projectionMatrix.elements[5] * size.height);
      }
      group.scale.setScalar(pixelSize * lerp(from, 1, opacity.value));
    },
    // After the camera has moved
    { before: "render" },
  );

  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}
