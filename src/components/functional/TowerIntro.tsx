import { Aim, Body, Extension, useWhileOnScreen, VirtualCamera } from "@pmndrs/klipp/react";
import { useFrame } from "@react-three/fiber";
import { useState } from "react";
import { combatActions } from "../../combat/actions";
import { enemyActions } from "../../enemies/actions";
import { afterSeconds } from "../../gameClock";
import { useCameraStore } from "../../stores/cameraStore";
import { useRecordStore } from "../../stores/recordStore";
import { useStatusStore } from "../../stores/statusStore";
import { world } from "../../world";
import { characterStatus } from "../player/characterStatus";
import { TOWER_POSITION } from "../scene/static-models/TowerNode";
import { BlendHints } from "@pmndrs/klipp";

/** How close to the tower the player has to come, in meters. */
const TRIGGER_DISTANCE = 22;

/** How long the tower stays on screen, in seconds. */
const SHOW_TIME = 1;

const [towerX, , towerZ] = TOWER_POSITION;

/** Turns the hologram on in front of the camera. `onEnd` isn't called if the player goes back to the menu before. */
function Reveal({ onEnd }: { onEnd: () => void }) {
  useWhileOnScreen(() => {
    combatActions(world).showHologram();
    return afterSeconds(SHOW_TIME, onEnd);
  });
  return null;
}

/** Shows the tower once the player gets to it. Then the enemies come. Not in a run that starts there. */
export default function TowerIntro() {
  const [stage, setStage] = useState<"waiting" | "playing" | "done">(() =>
    useStatusStore.getState().start === "tower" ? "done" : "waiting",
  );

  const start = () => {
    setStage("playing");
    useCameraStore.setState({ cinematicMode: true, towerShot: true });
    useStatusStore.setState({ controlsEnabled: false });
  };

  useFrame(
    () => {
      if (stage !== "waiting" || !useStatusStore.getState().controlsEnabled) return;

      const x = characterStatus.position.x - towerX;
      const z = characterStatus.position.z - towerZ;
      if (x * x + z * z < TRIGGER_DISTANCE * TRIGGER_DISTANCE) start();
    },
    { fps: 5 },
  );

  const end = () => {
    setStage("done");
    useCameraStore.setState({ cinematicMode: false, towerShot: false });
    useRecordStore.setState({ towerReached: true });
    enemyActions(world).startWave();
  };

  return (
    <VirtualCamera name="tower" active={stage === "playing"} priority={6} hints={BlendHints.ignoreTarget}>
      <Body.Follow target={TOWER_POSITION} offset={[9, 2, 5]} />
      <Aim.HardLookAt target={TOWER_POSITION} />
      <Extension.Recomposer tilt={-27} />
      <Reveal onEnd={end} />
    </VirtualCamera>
  );
}
