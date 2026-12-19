import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";
import { DRONE_DISTANCE, DRONE_SHOT_SPEED } from "../../enemies/config";
import { COUNT, starts, ways } from "../../enemies/droneShots";
import { gameTime } from "../../gameClock";
import createShotMaterial from "./createShotMaterial";

const BURST_TIME = 0.3;
/** The longest a shot can be seen, in seconds. The tower is a bit closer than that. */
const LIFETIME = DRONE_DISTANCE.max / DRONE_SHOT_SPEED + BURST_TIME;

const material = createShotMaterial({
  starts,
  ways,
  speed: DRONE_SHOT_SPEED,
  radius: 0.2,
  length: 0.4,
  muzzleDistance: 0,
  burstRadius: 0.9,
  burstTime: BURST_TIME,
  color: "#ff2a12",
  brightness: 4,
});

/** Glowing balls that the drones shoot at the tower. */
export default function DroneShots() {
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (!mesh.current) return;
    let visible = false;
    for (let shot = 0; shot < COUNT; shot++) visible ||= gameTime.value < starts.getW(shot) + LIFETIME;
    mesh.current.visible = visible;
  });

  return (
    <mesh ref={mesh} material={material} count={COUNT} visible={false} frustumCulled={false}>
      <sphereGeometry args={[1, 16, 12]} />
    </mesh>
  );
}
