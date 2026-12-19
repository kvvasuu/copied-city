import type { OrbitFollowBodyThree, PanTiltAimThree } from "@pmndrs/klipp/three";
import { useThree } from "@react-three/fiber";
import { useEffect, type RefObject } from "react";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { targetingActions } from "../../targeting/actions";
import { IsLocked } from "../../targeting/traits";
import { world } from "../../world";
import useKeyPress from "./useKeyPress";

interface CameraInputProps {
  orbitRef: RefObject<OrbitFollowBodyThree | null>;
  panTiltRef: RefObject<PanTiltAimThree | null>;
}

/** `F` switches between the player cameras, the right mouse button zooms them unless they are locked on a target. */
export default function CameraInput({ orbitRef, panTiltRef }: CameraInputProps) {
  const camera = useThree((state) => state.camera);

  useKeyPress("KeyF", () => {
    if (!useStatusStore.getState().controlsEnabled || useCameraStore.getState().cameraMode !== "gameplay") return;

    const view = useCameraStore.getState().view === "follow" ? "firstPerson" : "follow";
    // The next camera starts facing where the player looks now. Damped, as it can still be blending out.
    const next = view === "firstPerson" ? panTiltRef.current : orbitRef.current;
    next?.setFromRotation(camera.quaternion, { damping: 0.1 });
    targetingActions(world).release();
    useCameraStore.setState({ view });
  });

  // Read from the mouse itself: an `InputController` lets go of its buttons when its camera leaves the screen, which would
  // drop the zoom while switching cameras
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const { controlsEnabled, paused } = useStatusStore.getState();
      if (e.button !== 2 || !controlsEnabled || paused || world.queryFirst(IsLocked)) return;
      useCameraStore.setState({ zoomed: true });
    };
    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 2) useCameraStore.setState({ zoomed: false });
    };
    const handleBlur = () => useCameraStore.setState({ zoomed: false });

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  return null;
}
