import { useEffect, useEffectEvent } from "react";
import { useStatusStore } from "../../stores/statusStore";

/** Calls `onPress` when the key goes down, unless the game is paused. */
export default function useKeyPress(code: string, onPress: () => void) {
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.code === code && !e.repeat && !useStatusStore.getState().paused) onPress();
  });

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
