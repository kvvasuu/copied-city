import { useFrame } from "@react-three/fiber";
import { useState } from "react";
import { IS_TOUCH } from "../../device";
import { useSettingsStore } from "../../stores/settingsStore";
import { useStatusStore } from "../../stores/statusStore";
import Label from "../world-ui/Label";
import { CREAM } from "../world-ui/theme";
import { useHalfSize } from "./units";

/** How often the number changes, in milliseconds. */
const INTERVAL = 500;
/** From the right and from the top of the screen. On a phone it's under the button of the pause. */
const MARGIN = IS_TOUCH ? { x: 40, y: 118 } : { x: 32, y: 32 };

function Counter() {
  const playing = useStatusStore((state) => state.gameStarted && !state.paused);
  const { halfWidth, halfHeight } = useHalfSize();
  const [fps, setFps] = useState(0);
  const [stats] = useState(() => ({ since: 0, last: 0, frames: 0 }));

  useFrame(() => {
    const now = performance.now();
    // Starts over after a pause
    if (now - stats.last > INTERVAL) {
      stats.since = now;
      stats.frames = 0;
    } else stats.frames++;
    stats.last = now;
    if (now - stats.since < INTERVAL) return;

    setFps(Math.round((stats.frames * 1000) / (now - stats.since)));
    stats.since = now;
    stats.frames = 0;
  });

  return (
    <group visible={playing} position={[halfWidth - MARGIN.x, halfHeight - MARGIN.y, 0]}>
      <Label size={20} color={CREAM} anchor="right">
        {String(fps)}
      </Label>
    </group>
  );
}

/** In the top right corner during the game, when it is on in the settings. */
export default function FpsCounter() {
  const on = useSettingsStore((state) => state.fpsCounter);
  return on && <Counter />;
}
