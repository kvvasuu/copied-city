import { useEffect, useState } from "react";
import { playSound } from "../../sound/sounds";
import { wakeUi } from "../../uiClock";
import { setCursor } from "./cursor";

/** Whether the pointer is on something to click, and the handlers for it. Without them the pointer goes through. */
export default function usePointer(enabled: boolean, onClick: () => void) {
  const [hovered, setHovered] = useState(false);

  useEffect(wakeUi, [hovered]);

  useEffect(() => {
    if (!enabled) return;
    return () => {
      setHovered(false);
      setCursor("");
    };
  }, [enabled]);

  const handlers = enabled && {
    onClick: () => {
      playSound("click");
      onClick();
    },
    onPointerOver: () => {
      playSound("hover");
      setHovered(true);
      setCursor("pointer");
    },
    onPointerOut: () => {
      setHovered(false);
      setCursor("");
    },
  };
  return { hovered, handlers };
}
