import { useFrame } from "@react-three/fiber";
import { spring } from "math/time";
import { useState } from "react";
import { uiClock } from "../../uiClock";
import { openPmndrs } from "./links";
import { logoOpacity } from "./screenEffects";
import { HUD_HEIGHT, useHalfWidth } from "./units";
import usePointer from "./usePointer";

/** From the corner of the screen to the middle of the logo. */
const MIDDLE = 72;
const SIZE = 64;
const FADE_TIME = 0.1;

/** Lets the player click the logo, which `screenEffects` draws, and hides it when the menu is closed. */
export default function LogoLink({ enabled }: { enabled: boolean }) {
  const halfWidth = useHalfWidth();
  const { hovered, handlers } = usePointer(enabled, openPmndrs);
  const [opacity] = useState(() => spring.create());

  useFrame(() => {
    spring.damp(opacity, enabled ? (hovered ? 1 : 0.6) : 0, FADE_TIME, uiClock.delta);
    logoOpacity.value = opacity.value;
  });

  return (
    // Only for the pointer, which finds it while it is hidden
    <mesh position={[MIDDLE - halfWidth, HUD_HEIGHT / 2 - MIDDLE, 0]} visible={false} {...handlers}>
      <planeGeometry args={[SIZE, SIZE]} />
    </mesh>
  );
}
