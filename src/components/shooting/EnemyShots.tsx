import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";
import { DRONE, SHOT_SPEED } from "../../enemies/config";
import { enemyShots, sizes } from "../../enemies/shots";
import { gameTime } from "../../gameClock";
import createShotMaterial from "./createShotMaterial";

const BURST_TIME = 0.3;
/** The longest a shot can be seen, in seconds. The tower is a bit closer than that. */
const LIFETIME = DRONE.distance.max / SHOT_SPEED + BURST_TIME;

const material = createShotMaterial({
  shots: enemyShots,
  sizes,
  speed: SHOT_SPEED,
  radius: 0.2,
  length: 0.4,
  muzzleDistance: 0,
  burstRadius: 0.9,
  burstTime: BURST_TIME,
  color: "#ff2a12",
  brightness: 4,
});

/** Glowing balls that the enemies shoot at the tower. */
export default function EnemyShots() {
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (!mesh.current) return;
    const { count, starts } = enemyShots;
    let visible = false;
    for (let shot = 0; shot < count; shot++) visible ||= gameTime.value < starts.getW(shot) + LIFETIME;
    mesh.current.visible = visible;
  });

  return (
    <mesh ref={mesh} material={material} count={enemyShots.count} visible={false} frustumCulled={false}>
      <sphereGeometry args={[1, 16, 12]} />
    </mesh>
  );
}
