import { useFrame } from "@react-three/fiber";
import { spring } from "math/time";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Group } from "three";
import { uiClock, wakeUi } from "../../uiClock";
import { createFade, FadeContext } from "./fadeContext";

const FADE_TIME = 0.1;

interface FadeProps {
  visible: boolean;
  /** Of the letters, see `createFade`. Only the first one counts. */
  weight?: number;
  children: ReactNode;
}

/** Fades its children in and out. They stay mounted while hidden to show up at once. */
export default function Fade({ visible, weight, children }: FadeProps) {
  const ref = useRef<Group>(null);
  const [fade] = useState(() => createFade(0, weight));
  const [progress] = useState(() => spring.create());

  useEffect(wakeUi, [visible]);

  useFrame(() => {
    if (!ref.current) return;
    spring.damp(progress, visible ? 1 : 0, FADE_TIME, uiClock.delta);
    fade.opacity.value = progress.value > 0.01 ? progress.value : 0;
    ref.current.visible = fade.opacity.value > 0;
  });

  return (
    <group ref={ref} visible={false}>
      <FadeContext value={fade}>{children}</FadeContext>
    </group>
  );
}
