import { useFrame, useThree } from "@react-three/fiber";
import { useHas } from "koota/react";
import { useEffect, useRef } from "react";
import { IS_TOUCH } from "../../device";
import { updateClock } from "../../gameClock";
import { runSchedule } from "../../schedule";
import { playSound } from "../../sound/sounds";
import { useStatusStore } from "../../stores/statusStore";
import { updateTime } from "../../time/systems";
import { SlowMotion } from "../../time/traits";
import { getSpeed } from "../../time/values";
import { isUiAwake, updateUiClock, wakeUi } from "../../uiClock";
import { world } from "../../world";

/**
 * Runs the clock and the systems of the game, and stops its frames while it is paused, with `Escape` or when the window
 * loses focus. Between pauses the pointer stays locked, except under the screen of the victory, where the game runs. A
 * touch screen has no pointer to lock.
 */
export default function GameLoop() {
  const gameStarted = useStatusStore((state) => state.gameStarted);
  const paused = useStatusStore((state) => state.paused);
  const won = useStatusStore((state) => state.page === "victory");
  const playing = gameStarted && !paused && !won;
  const slow = useHas(world, SlowMotion);

  const canvas = useThree((state) => state.renderer.domElement);
  const size = useThree((state) => state.size);
  const setFrameloop = useThree((state) => state.setFrameloop);
  const advance = useThree((state) => state.advance);
  const lastFrame = useRef(0);

  useFrame(
    ({ time, elapsed }) => {
      lastFrame.current = time;
      updateTime(world, elapsed);
      updateClock(elapsed);
      updateUiClock();
    },
    { phase: "start" },
  );

  useFrame(() => runSchedule(world));

  useEffect(() => {
    if (!playing) return;
    const pause = () => useStatusStore.setState({ paused: true });
    const pauseHidden = () => document.hidden && pause();
    const lockPointer = () => {
      if (!IS_TOUCH && document.pointerLockElement !== canvas) canvas.requestPointerLock?.()?.catch(() => {});
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") pause();
      else lockPointer();
    };
    // `Escape` unlocks the pointer without a `keydown`
    const onLockChange = () => {
      if (!document.pointerLockElement) pause();
    };

    lockPointer();
    // The browser can refuse for a moment after `Escape`, so try again on the next input
    window.addEventListener("pointerdown", lockPointer);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", pause);
    // A phone that switches to another app doesn't always take the focus away
    document.addEventListener("visibilitychange", pauseHidden);
    document.addEventListener("pointerlockchange", onLockChange);
    return () => {
      window.removeEventListener("pointerdown", lockPointer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", pauseHidden);
      document.removeEventListener("pointerlockchange", onLockChange);
      document.exitPointerLock?.();
    };
  }, [playing, canvas]);

  useEffect(() => {
    if (!paused) return;
    // Resumes on the release: a browser can take the rest of the press as leaving the new pointer lock and pause again
    let pressed = false;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Escape" || e.repeat) return;
      const { page } = useStatusStore.getState();
      // The player has to choose an upgrade, or how to go on after a defeat
      if (page === "upgrade" || page === "defeat") return;
      if (page) {
        playSound("click");
        useStatusStore.setState({ page: null });
      } else pressed = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Escape" && pressed) useStatusStore.setState({ paused: false });
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [paused]);

  useEffect(() => {
    setFrameloop(paused || slow ? "never" : "always");
  }, [paused, slow, setFrameloop]);

  // In slow motion the frames come from here, each a bit after the last one. So everything slows down but the UI
  useEffect(() => {
    if (paused || !slow) return;
    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      advance(lastFrame.current + Math.max(now - last, 0) * getSpeed(world));
      last = now;
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [paused, slow, advance]);

  // Draws the moment of the pause again while the UI over it changes, and on a resized canvas, which is blank
  useEffect(() => {
    if (!paused) return;
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (isUiAwake()) advance(lastFrame.current);
    };
    wakeUi();
    draw();
    return () => cancelAnimationFrame(frame);
  }, [paused, size, advance]);

  return null;
}
