import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useStatusStore } from "../../stores/statusStore";

/** Draws fewer pixels once a phone can't keep up. Not in the menu, as the first frames are slow anywhere. */
export default function PixelSaver() {
  const playing = useStatusStore((state) => state.gameStarted && !state.paused);
  const setDpr = useThree((state) => state.setDpr);
  return playing && <PerformanceMonitor onDecline={() => setDpr(1)} />;
}
