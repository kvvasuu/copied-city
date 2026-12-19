import { useEffect, useEffectEvent } from "react";
import { setCursor } from "./cursor";

/** Calls `onKey` while something in a menu is enabled, also when the game is paused. `Escape` is up to `GameLoop`. */
export default function useMenuKeys(enabled: boolean, onKey: (e: KeyboardEvent) => void) {
  const onKeyDown = useEffectEvent(onKey);

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      // It can close under the pointer
      setCursor("");
    };
  }, [enabled]);
}
