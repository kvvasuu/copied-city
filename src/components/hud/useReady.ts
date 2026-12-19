import { useEffect, useState } from "react";

/** In milliseconds. */
const READY_TIME = 400;

/** Whether a screen that opens in the middle of the game can be used: not by a click or a key meant for the game. */
export default function useReady(visible: boolean) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setReady(true), READY_TIME);
    return () => {
      clearTimeout(timer);
      setReady(false);
    };
  }, [visible]);

  return ready;
}
