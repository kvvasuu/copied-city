import { useWhileOnScreen } from "@pmndrs/klipp/react";
import { useStatusStore } from "../../stores/statusStore";

/** Both player cameras are on screen for a moment while they switch, so controls stay on until the last one leaves. */
let camerasOnScreen = 0;

/** Lets the player move while the camera this is in is on screen. */
export default function PlayerControls({ blendThreshold }: { blendThreshold: number }) {
  useWhileOnScreen(
    () => {
      camerasOnScreen++;
      useStatusStore.setState({ controlsEnabled: true });
      return () => {
        camerasOnScreen--;
        if (camerasOnScreen === 0) useStatusStore.setState({ controlsEnabled: false });
      };
    },
    { blendThreshold },
  );

  return null;
}
