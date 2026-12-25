import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Mesh } from "three";
import { Hittable } from "../../combat/traits";
import { IS_TOUCH } from "../../device";
import { gameTime } from "../../gameClock";
import { EXHAUSTED_FIRE_RATE } from "../../player/config";
import { isExhausted } from "../../player/values";
import { shootingActions } from "../../shooting/actions";
import { MUZZLE_DISTANCE, RANGE, SPEED } from "../../shooting/config";
import { playerShots } from "../../shooting/shots";
import { useStatusStore } from "../../stores/statusStore";
import { getTarget } from "../../targeting/values";
import { getUpgradeValue } from "../../upgrades/values";
import { world } from "../../world";
import createShotMaterial from "./createShotMaterial";

/** How long a shot bursts where it hits, in seconds. */
const BURST_TIME = 0.15;
/** The longest a shot can be seen, in seconds. */
const LIFETIME = RANGE / SPEED + BURST_TIME;

const shotMaterial = createShotMaterial({
  shots: playerShots,
  speed: SPEED,
  radius: 0.05,
  length: 1.6,
  muzzleDistance: MUZZLE_DISTANCE,
  burstRadius: 0.35,
  burstTime: BURST_TIME,
  color: "#ffef96",
  brightness: 3.5,
});

/** Fires at the target on its own, so that the thumbs only have to move and to look around. */
function useAutomaticFire(enabled: boolean) {
  useFrame(() => {
    if (!enabled) return;
    const firing = !!getTarget(world)?.has(Hittable);
    if (firing !== useStatusStore.getState().firing) useStatusStore.setState({ firing });
  });
}

/**
 * Glowing shots that the player fires while the left mouse button is held, and the ones of the wreck. With fingers they
 * go off on their own.
 */
export default function Shots() {
  const controlsEnabled = useStatusStore((state) => state.controlsEnabled && !state.paused);
  const mesh = useRef<Mesh>(null);
  const nextShot = useRef(0);

  useAutomaticFire(IS_TOUCH && controlsEnabled);

  useEffect(() => {
    if (!controlsEnabled) return;
    const stop = () => useStatusStore.setState({ firing: false });
    const handleMouseDown = (e: MouseEvent) => {
      // A click that only locks the pointer doesn't shoot
      if (e.button === 0 && document.pointerLockElement) useStatusStore.setState({ firing: true });
    };
    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) stop();
    };

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      stop();
    };
  }, [controlsEnabled]);

  useFrame(
    ({ camera, delta }) => {
      const time = gameTime.value;
      if (useStatusStore.getState().firing && time >= nextShot.current) {
        const rate = isExhausted(world) ? EXHAUSTED_FIRE_RATE : getUpgradeValue(world, "fireRate");
        // From the last shot and not from now, so the frame rate doesn't slow the fire down
        nextShot.current = Math.max(nextShot.current, time - delta) + 1 / rate;
        shootingActions(world).fire(camera);
      }
      if (mesh.current) mesh.current.visible = time < playerShots.latest + LIFETIME;
    },
    // Once the camera has moved
    { after: "update" },
  );

  return (
    <mesh ref={mesh} material={shotMaterial} count={playerShots.count} frustumCulled={false}>
      <sphereGeometry args={[1, 12, 8]} />
    </mesh>
  );
}
