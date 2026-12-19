import { Damper, type CameraPiece } from "@pmndrs/klipp";
import { useVirtualCamera } from "@pmndrs/klipp/react";
import { useThree } from "@react-three/fiber";
import { clamp, degreesToRadians } from "math";
import { useEffect, useState } from "react";
import { Quaternion, Vector3 } from "three";
import { useCameraStore } from "../../stores/cameraStore";

const MAX_ELEVATION = degreesToRadians(85);

const rotation = new Quaternion();
const pitch = new Quaternion();
const cameraRotation = new Quaternion();
const offset = new Vector3();
const axis = new Vector3();
const target = new Vector3();
const referenceUp = new Vector3();

function pointerDrift(pointer: { x: number; y: number }) {
  const xDamper = new Damper();
  const yDamper = new Damper();
  let x = 0;
  let y = 0;

  const piece: CameraPiece & { drifting: boolean } = {
    drifting: true,
    update: (out, dt, justActivated) => {
      if (justActivated) {
        xDamper.reset();
        yDamper.reset();
      }

      // A drift that is turned off goes back to zero with the same damping, and doesn't vanish in one frame
      const targetX = piece.drifting ? pointer.x * degreesToRadians(6) : 0;
      const targetY = piece.drifting ? pointer.y * degreesToRadians(5) : 0;
      x = xDamper.update(x, targetX, 0.5, dt);
      y = yDamper.update(y, targetY, 0.5, dt);

      const moving = x !== targetX || y !== targetY;
      if (!out.hasLookAtTarget || (x === 0 && y === 0)) return moving;

      target.fromArray(out.lookAtTarget);
      referenceUp.fromArray(out.referenceUp);
      offset.fromArray(out.position).sub(target);

      // Turns around the target and doesn't move by meters, so it looks the same from any distance
      rotation.setFromAxisAngle(referenceUp, x);
      offset.applyQuaternion(rotation);

      // Stops before the pole, as the picture turns over behind it
      const elevation = Math.asin(clamp(offset.dot(referenceUp) / offset.length(), -1, 1));
      axis.crossVectors(offset, referenceUp);
      if (axis.lengthSq() > 1e-8) {
        pitch.setFromAxisAngle(axis.normalize(), clamp(y, -MAX_ELEVATION - elevation, MAX_ELEVATION - elevation));
        offset.applyQuaternion(pitch);
        rotation.premultiply(pitch);
      }

      // Turns the whole camera, so the target stays where the Aim has put it on the screen. `lookAt` would center it.
      target.add(offset).toArray(out.position);
      cameraRotation.fromArray(out.quaternion).premultiply(rotation).toArray(out.quaternion);

      return moving;
    },
  };
  return piece;
}

export default function PointerDriftPiece() {
  const camera = useVirtualCamera();
  const pointer = useThree((state) => state.pointer);
  const cameraMode = useCameraStore((state) => state.cameraMode);
  const drifting = cameraMode === "menu";
  const [drift] = useState(() => pointerDrift(pointer));

  useEffect(() => {
    drift.drifting = drifting;
  }, [drift, drifting]);

  useEffect(() => camera.addExtension(drift), [camera, drift]);

  return null;
}
