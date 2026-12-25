import { PerformanceMonitor } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useState } from "react";
import type { WebGPURenderer } from "three/webgpu";
import { useStatusStore } from "../../stores/statusStore";

/** How long the graphics card can take to be done with a frame, in milliseconds. After that, others were in its way. */
const MAX_DELAY = 50;
/** With so many late ones in a row the phone can't keep up. */
const MAX_LATE = 10;

/** Safari draws 60 frames a second also while the graphics card falls behind. Then they only show up late. */
function DelayMonitor({ onDecline }: { onDecline: () => void }) {
  const [frames] = useState(() => ({ waiting: false, late: 0 }));

  useFrame(
    ({ renderer }) => {
      // Only WebGPU has one
      const { device } = (renderer as WebGPURenderer).backend as { device?: GPUDevice };
      if (!device || frames.waiting) return;

      const sentAt = performance.now();
      frames.waiting = true;
      device.queue.onSubmittedWorkDone().then(() => {
        frames.waiting = false;
        frames.late = performance.now() - sentAt > MAX_DELAY ? frames.late + 1 : 0;
        if (frames.late === MAX_LATE) onDecline();
      });
    },
    // After all that draws
    { phase: "finish", priority: -Infinity },
  );

  return null;
}

/** Draws fewer pixels once a phone can't keep up. Not in the menu, as the first frames are slow anywhere. */
export default function PixelSaver() {
  const playing = useStatusStore((state) => state.gameStarted && !state.paused);
  const setDpr = useThree((state) => state.setDpr);
  const savePixels = () => setDpr(1);

  return (
    playing && (
      <>
        <PerformanceMonitor onDecline={savePixels} />
        <DelayMonitor onDecline={savePixels} />
      </>
    )
  );
}
