import { BlendHints } from "@pmndrs/klipp";
import { Aim, Body, Extension, useWhileOnScreen, VirtualCamera } from "@pmndrs/klipp/react";
import { useFrame } from "@react-three/fiber";
import { useState } from "react";
import { afterSeconds } from "../../gameClock";
import { characterStatus } from "../../player/characterStatus";
import { useCameraStore } from "../../stores/cameraStore";
import { useRecordStore } from "../../stores/recordStore";
import { useStatusStore } from "../../stores/statusStore";
import { towerActions } from "../../tower/actions";
import { TOWER_POSITION } from "../../tower/config";
import { waveActions } from "../../waves/actions";
import { world } from "../../world";

/** How close to the tower the player has to come, in meters. Then it's already on this side of the force field. */
const TRIGGER_DISTANCE = 20;

/** How long the tower stays on screen, in seconds. */
const SHOW_TIME = 1;

const [towerX, , towerZ] = TOWER_POSITION;

/** Turns the hologram on in front of the camera. `onEnd` isn't called if the player goes back to the menu before. */
function Reveal({ onEnd }: { onEnd: () => void }) {
  useWhileOnScreen(() => {
    towerActions(world).showHologram();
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
    waveActions(world).start();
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
