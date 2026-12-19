import { useFrame } from "@react-three/fiber";
import { spring } from "math/time";
import { useState } from "react";
import { uniform } from "three/tsl";
import { uiClock } from "../../uiClock";
import { useFade } from "../world-ui/fadeContext";

const FILL_TIME = 0.06;

/** A uniform that goes to 1 when something is chosen, and back to 0. */
export default function useFill(chosen: boolean) {
  const { opacity } = useFade();
  const [progress] = useState(() => spring.create());
  const [filled] = useState(() => uniform(0));

  useFrame(() => {
    if (opacity.value === 0) return;
    spring.damp(progress, chosen ? 1 : 0, FILL_TIME, uiClock.delta);
    filled.value = progress.value;
  });

  return filled;
}
