import type { LensExtension } from "@pmndrs/klipp";
import { Extension, type LensProps } from "@pmndrs/klipp/react";
import { useFrame } from "@react-three/fiber";
import { vec2 } from "math";
import { useEffect, useRef } from "react";
import { characterStatus } from "../../player/characterStatus";
import { useCameraStore } from "../../stores/cameraStore";

const velocity = vec2.create();

interface PlayerLensProps extends Pick<LensProps, "fov" | "fovDamping"> {
  /** Replaces `fov` while the player dashes. */
  dashFov?: number;
}

/** The lens of a player camera. Zooms in while `zoomed` is set. */
export default function PlayerLens({ fov, fovDamping, dashFov }: PlayerLensProps) {
  const lensRef = useRef<LensExtension>(null);
  const zoomed = useCameraStore((state) => state.zoomed);

  useEffect(() => {
    lensRef.current?.zoom.easeTo(zoomed ? Math.log(3) : 0, 0.1);
  }, [zoomed]);

  useFrame(() => {
    if (!lensRef.current || dashFov === undefined) return;
    const { x, z } = characterStatus.linvel;
    lensRef.current.fov = vec2.length(vec2.set(velocity, x, z)) > 10 ? dashFov : fov;
  });

  return <Extension.Lens ref={lensRef} fov={fov} fovDamping={fovDamping} />;
}
