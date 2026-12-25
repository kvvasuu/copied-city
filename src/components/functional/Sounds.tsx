import { useFrame, useThree } from "@react-three/fiber";
import { createQuery, Not } from "koota";
import { clamp } from "math";
import { useEffect } from "react";
import { WAY_SPEED } from "../../boss/config";
import { Boss } from "../../boss/traits";
import { Destroyed } from "../../combat/traits";
import { Position } from "../../ecs/traits";
import { Landing } from "../../enemies/traits";
import { characterStatus } from "../../player/characterStatus";
import { AMBIENCE_IN_BATTLE } from "../../sound/config";
import { playSound, setListener, setLoop, setPaused, setSpeed, setVolume, sleep, wake } from "../../sound/sounds";
import { getMusic } from "../../sound/values";
import { useSettingsStore } from "../../stores/settingsStore";
import { useStatusStore } from "../../stores/statusStore";
import { getSpeed } from "../../time/values";
import { world } from "../../world";
import useImpact from "../player/useImpact";

const driving = createQuery(Boss, Not(Landing), Not(Destroyed));

/** The engine of the tank is louder and higher the faster it goes. */
function updateEngine() {
  const boss = world.queryFirst(driving);
  if (!boss) {
    setLoop("engine", 0);
    return;
  }
  const speed = clamp(Math.abs(boss.get(Boss)!.speed.value) / WAY_SPEED, 0, 1);
  setLoop("engine", 0.5 + 0.5 * speed, boss.get(Position)!, 0.85 + 0.3 * speed);
}

/** Keeps the sounds in step with the game, and plays the ones that go on and on. All stop in another window. */
export default function Sounds() {
  const camera = useThree((state) => state.camera);
  const volume = useSettingsStore((state) => state.volume);
  const paused = useStatusStore((state) => state.paused);

  useEffect(() => setListener(camera), [camera]);
  useEffect(() => setVolume(volume), [volume]);
  useEffect(() => setPaused(paused), [paused]);

  useFrame(() => {
    setSpeed(getSpeed(world));
    const music = getMusic(world);
    setLoop("battle", music === "battle" ? 1 : 0);
    setLoop("boss", music === "boss" ? 1 : 0);
    setLoop("ambience", music ? AMBIENCE_IN_BATTLE : 1);
    updateEngine();
  });

  useImpact(([x, y, z], strength) => {
    if (y !== 0) playSound("touchdown", characterStatus.position, 0.4 + 0.6 * strength);
    if (x !== 0 || z !== 0) playSound("bump", characterStatus.position, 0.4 + 0.6 * strength);
  });

  useEffect(() => {
    const sleepHidden = () => (document.hidden ? sleep() : wake());

    // Before the handlers of the menus, so that the first click sounds too. A finger counts only once it's lifted
    window.addEventListener("pointerdown", wake, true);
    window.addEventListener("pointerup", wake, true);
    window.addEventListener("keydown", wake, true);
    window.addEventListener("focus", wake);
    window.addEventListener("blur", sleep);
    document.addEventListener("visibilitychange", sleepHidden);
    return () => {
      window.removeEventListener("pointerdown", wake, true);
      window.removeEventListener("pointerup", wake, true);
      window.removeEventListener("keydown", wake, true);
      window.removeEventListener("focus", wake);
      window.removeEventListener("blur", sleep);
      document.removeEventListener("visibilitychange", sleepHidden);
    };
  }, []);

  return null;
}
