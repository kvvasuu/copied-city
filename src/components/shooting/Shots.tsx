import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Mesh } from "three";
import { color, instancedDynamicBufferAttribute, max, min, mix, positionGeometry, select, vec3 } from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { gameTime } from "../../gameClock";
import { EXHAUSTED_FIRE_RATE } from "../../player/config";
import { isExhausted } from "../../player/values";
import { useStatusStore } from "../../stores/statusStore";
import { getUpgradeValue } from "../../upgrades/values";
import { world } from "../../world";
import { COUNT, fire, MUZZLE_DISTANCE, RANGE, SPEED, starts, ways } from "./shooting";

/** In meters. */
const RADIUS = 0.05;
const LENGTH = 1.6;
/** What a shot turns into where it hits. In meters and seconds. */
const BURST_RADIUS = 0.35;
const BURST_TIME = 0.15;
/** The longest a shot can be seen, in seconds. */
const LIFETIME = RANGE / SPEED + BURST_TIME;

/** Flies each shot from its start along its way, all in the shader. */
function createShotMaterial() {
  const start = instancedDynamicBufferAttribute<"vec4">(starts, "vec4");
  const way = instancedDynamicBufferAttribute<"vec4">(ways, "vec4");
  const travelled = gameTime.sub(start.w).mul(SPEED);
  // 0 in the air, then up to 1 after the hit
  const burst = travelled
    .sub(way.w)
    .div(SPEED * BURST_TIME)
    .clamp(0, 1)
    .toVarying();

  const along = way.xyz;
  const side = vec3(0, 1, 0).cross(along).normalize();
  const up = along.cross(side);
  const radius = mix(RADIUS, BURST_RADIUS, burst.oneMinus().pow(3).oneMinus());
  const size = select(burst.lessThan(1), radius, 0);

  // A shot comes out of the muzzle tip first, and its tail still flies up to the hit
  const tip = min(travelled, way.w);
  const tail = travelled.sub(LENGTH).max(MUZZLE_DISTANCE).min(way.w);
  const halfLength = max(tip.sub(tail).div(2), size);
  const shape = positionGeometry.mul(vec3(size, size, halfLength));

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  material.positionNode = start.xyz
    .add(along.mul(tip.add(tail).div(2).add(shape.z)))
    .add(side.mul(shape.x))
    .add(up.mul(shape.y));
  // Brighter than white for the bloom
  material.colorNode = color("#ffef96").mul(3.5);
  material.opacityNode = burst.oneMinus();
  return material;
}

const shotMaterial = createShotMaterial();

/** Glowing shots that the player fires while the left mouse button is held. */
export default function Shots() {
  const controlsEnabled = useStatusStore((state) => state.controlsEnabled && !state.paused);
  const mesh = useRef<Mesh>(null);
  const nextShot = useRef(0);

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
        fire(camera);
      }
      if (mesh.current) mesh.current.visible = time < nextShot.current + LIFETIME;
    },
    // Once the camera has moved
    { after: "update" },
  );

  return (
    <mesh ref={mesh} material={shotMaterial} count={COUNT} frustumCulled={false}>
      <sphereGeometry args={[1, 12, 8]} />
    </mesh>
  );
}
