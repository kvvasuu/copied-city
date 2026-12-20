import { createActions } from "koota";
import { playSound } from "../sound/sounds";
import { useCameraStore } from "../stores/cameraStore";

export const fallenPodActions = createActions(() => ({
  /** The camera goes up to it, with a caption about what it left. */
  inspect: () => {
    useCameraStore.setState({ sight: "fallenPod", cinematicMode: true });
    playSound("signal");
  },

  /** Back to the player. */
  leave: () => useCameraStore.setState({ sight: null, cinematicMode: false }),
}));
