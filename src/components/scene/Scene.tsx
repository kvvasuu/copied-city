import { MeshObstacles } from "@pmndrs/klipp/react";
import { MeshObstaclesThree } from "@pmndrs/klipp/three";
import { degreesToRadians } from "math";
import { shotObstacles } from "../../shooting/obstacles";
import { useMainStore } from "../../stores/mainStore";
import StaticCollider from "../collision/StaticCollider";
import InteractionSystem from "../interaction/InteractionSystem";
import ImpactDust from "../player/ImpactDust";
import Player from "../player/Player";
import EnemyShots from "../shooting/EnemyShots";
import Shots from "../shooting/Shots";
import AimCrosshair from "../targeting/AimCrosshair";
import LockMarker from "../targeting/LockMarker";
import AirParticles from "./AirParticles";
import Tank from "./boss/Tank";
import Debris from "./debris/Debris";
import FallenPod from "./interactive/FallenPod";
import GuideLine from "./interactive/GuideLine";
import LandingBeams from "./interactive/LandingBeams";
import PickableItems from "./interactive/PickableItems";
import Shards from "./interactive/Shards";
import Terminal from "./interactive/Terminal";
import WreckedPod from "./interactive/WreckedPod";
import RotatingCube from "./RotatingCube";
import CopiedCity, { cityCollider, Ground } from "./static-models/CopiedCity";
import ForceField from "./static-models/ForceField";
import PMNDRS from "./static-models/PMNDRS";
import { towerHologram } from "./static-models/TowerHologram";

export function Scene() {
  const terrain = useMainStore((state) => state.terrain);

  return (
    <group name="Scene">
      <group name="StaticObjects">
        <RotatingCube size={6} position={[-53.32, 37, -15.71]} rotationOffset={0} />
        <RotatingCube size={2.6} position={[32, 16, -9.34]} rotationOffset={degreesToRadians(90)} />
        <RotatingCube size={2.6} position={[-37.3, 16, 21]} rotationOffset={degreesToRadians(180)} />

        <RotatingCube size={3.6} position={[-10.5, 13.5, -23]} rotationOffset={degreesToRadians(90)} />

        {/* Shots stop at what looks solid. In places the collider is far in front of it. */}
        <MeshObstacles ref={shotObstacles} register={false} autoUpdate={false} ignore={[cityCollider, towerHologram]}>
          <MeshObstacles autoUpdate={false}>
            <CopiedCity />

            <PMNDRS />
          </MeshObstacles>

          <StaticCollider>
            <MeshObstacles
              ref={(ref: MeshObstaclesThree) => {
                if (ref && !terrain?.current)
                  useMainStore.setState({
                    terrain: { current: ref },
                  });
              }}
              register={false}
              autoUpdate={false}
            >
              <Ground />
            </MeshObstacles>
          </StaticCollider>
        </MeshObstacles>
      </group>

      <ForceField />
      <PickableItems />
      <Terminal />
      <GuideLine />
      <FallenPod />
      <WreckedPod />
      <Shards />
      <Debris />
      <Tank />
      <LandingBeams />

      <InteractionSystem />
      <LockMarker />
      <AimCrosshair />

      <AirParticles />
      <Player />
      <Shots />
      <EnemyShots />
      <ImpactDust />
    </group>
  );
}
