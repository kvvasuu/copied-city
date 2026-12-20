import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { Camera, Object3D } from "three";
import showAll from "./showAll";

export type PreloadProps = {
  all?: boolean;
  scene?: Object3D;
  camera?: Camera;
  /** Once all that it waits for is loaded, as it starts to compile. */
  onStart?: () => void;
  onComplete?: () => void;
};

export function Preload({ all, scene, camera, onStart, onComplete }: PreloadProps) {
  const renderer = useThree((state) => state.renderer);
  const defaultCamera = useThree((state) => state.camera);
  const defaultScene = useThree((state) => state.scene);

  // Out of the promise, for the error boundary
  const [error, setError] = useState<unknown>();
  if (error) throw error;

  useEffect(() => {
    let cancelled = false;
    const targetScene = scene || defaultScene;
    const targetCamera = camera || defaultCamera;

    const compile = async () => {
      const restore = all ? showAll(targetScene) : undefined;
      // Collects the objects before it returns. In any frame in between, the ones that hide themselves would be left out.
      const compiled = renderer.compileAsync(targetScene, targetCamera);
      restore?.();
      await compiled;

      if (!cancelled) onComplete?.();
    };

    // A frame later, so that a mount React takes back at once, like in StrictMode, doesn't compile
    const frame = requestAnimationFrame(() => {
      onStart?.();
      compile().catch(setError);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
    // Only once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
