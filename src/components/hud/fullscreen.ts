import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
};

export const useFullscreen = () => useSyncExternalStore(subscribe, () => !!document.fullscreenElement);

/** Not in every browser, so the types leave it out. */
const { keyboard } = navigator as { keyboard?: { lock: (keys: string[]) => Promise<void> } };

/** Browsers allow it only after a click or a key. */
export async function toggleFullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen();
  try {
    await document.documentElement.requestFullscreen();
    // `Escape` then only pauses the game. Held, it leaves the full screen.
    await keyboard?.lock(["Escape"]);
  } catch {
    // Refused, so nothing changes
  }
}
