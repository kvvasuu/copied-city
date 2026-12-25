import { useFrame } from "@react-three/fiber";
import { lerp } from "math";
import { useRef, type ReactNode } from "react";
import { Quaternion, Vector3, type Group, type Vector3Tuple } from "three";
import { IS_TOUCH } from "../../device";
import { getUnit } from "../hud/units";
import { useFade } from "./fadeContext";

/** Size of a pixel in the scene, in meters. */
const PIXEL_SIZE = 0.0025;

const rotation = new Quaternion();
const toGroup = new Vector3();
const ahead = new Vector3();

interface BillboardProps {
  position?: Vector3Tuple;
  /** Keeps the size on screen at any distance, so a unit is a pixel of the screen. On a phone it's one of the HUD. */
  screenSpace?: boolean;
  /** For what is there to be read: a phone shows it this many times as big as it looks at 1080p. */
  phoneScale?: number;
  /** Scale it fades in from and out to. */
  from?: number;
  children: ReactNode;
}

/** Turns its children to the camera. They are laid out in pixels. */
export default function Billboard({ position, screenSpace = false, phoneScale, from = 0.7, children }: BillboardProps) {
  const ref = useRef<Group>(null);
  const { opacity } = useFade();

  useFrame(
    ({ camera, size }) => {
      const group = ref.current;
      if (!group?.parent || opacity.value === 0) return;

      group.parent.getWorldQuaternion(rotation).invert();
      group.quaternion.multiplyQuaternions(rotation, camera.quaternion);

      const unit = IS_TOUCH ? getUnit(size) : 1;
      let pixelSize = PIXEL_SIZE;
      if (screenSpace) {
        const depth = group.getWorldPosition(toGroup).sub(camera.position).dot(camera.getWorldDirection(ahead));
        // This element is 1 / tan(fov / 2), with the zoom
        pixelSize = (2 * depth * unit) / (camera.projectionMatrix.elements[5] * size.height);
      } else if (IS_TOUCH && phoneScale) pixelSize *= (phoneScale * unit * 1080) / size.height;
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
