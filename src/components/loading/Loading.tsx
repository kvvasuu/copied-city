import { useProgress } from "@react-three/drei";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStatusStore } from "../../stores/statusStore";
import LoadingScreen from "./LoadingScreen";

const loadingSteps = [
  "Waking up the pod",
  "Battery: Full",
  "Copying the city",
  "Buildings: In place",
  "Sweeping the streets",
  "Raising the tower",
  "Tower: Standing",
  "Compiling shaders",
  "Turning on the light",
  "Shadows: Long enough",
  "Placing the cameras",
  "Blends: Smooth",
  "Warming up the thrusters",
  "Loading the gun",
  "Watching the sky",
  "Enemies: On their way",
  "Everything in place",
  "Ready",
];

/** In HTML, as it waits for the shaders that the rest of the UI is drawn with. */
export default function Loading() {
  const { active, progress } = useProgress();
  const progressRef = useRef(0);
  const rafRef = useRef(0);
  const stepsRef = useRef<HTMLDivElement | null>(null);
  const sceneLoaded = useStatusStore((state) => state.sceneLoaded);
  const sceneRendered = useStatusStore((state) => state.sceneRendered);
  const [fadedOut, setFadedOut] = useState(false);

  const updateProgress = useCallback(() => {
    progressRef.current += (progress - progressRef.current) / 2;
    if (progressRef.current > 0.95 * progress || progress === 100) progressRef.current = progress;

    if (stepsRef.current) {
      const count = Math.ceil((progressRef.current / 100) * loadingSteps.length);
      stepsRef.current.innerText = loadingSteps.slice(0, count).join("\n");
    }
    if (progressRef.current < progress) rafRef.current = requestAnimationFrame(updateProgress);
  }, [progress]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    if (active === sceneLoaded) t = setTimeout(() => useStatusStore.setState({ sceneLoaded: !active }), 300);
    return () => clearTimeout(t);
  }, [sceneLoaded, active]);

  useEffect(() => {
    updateProgress();
    return () => cancelAnimationFrame(rafRef.current);
  }, [updateProgress]);

  if (fadedOut) return null;

  return <LoadingScreen done={sceneRendered} onFadedOut={() => setFadedOut(true)} stepsRef={stepsRef} />;
}
