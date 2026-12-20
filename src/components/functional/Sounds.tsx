import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { setListener, setPaused, setSpeed, setVolume, sleep, wake } from "../../sound/sounds";
import { useSettingsStore } from "../../stores/settingsStore";
import { useStatusStore } from "../../stores/statusStore";
import { getSpeed } from "../../time/values";
import { world } from "../../world";

/** Keeps the sounds in step with the game. They stop while the player is in another window. */
export default function Sounds() {
  const camera = useThree((state) => state.camera);
  const volume = useSettingsStore((state) => state.volume);
  const paused = useStatusStore((state) => state.paused);

  useEffect(() => setListener(camera), [camera]);
  useEffect(() => setVolume(volume), [volume]);
  useEffect(() => setPaused(paused), [paused]);

  useFrame(() => setSpeed(getSpeed(world)));

  useEffect(() => {
    // Before the handlers of the menus, so that the first click sounds too
    window.addEventListener("pointerdown", wake, true);
    window.addEventListener("keydown", wake, true);
    window.addEventListener("focus", wake);
    window.addEventListener("blur", sleep);
    return () => {
      window.removeEventListener("pointerdown", wake, true);
      window.removeEventListener("keydown", wake, true);
      window.removeEventListener("focus", wake);
      window.removeEventListener("blur", sleep);
    };
  }, []);

  return null;
}
