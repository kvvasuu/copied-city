import { createActions } from "koota";
import { useCameraStore } from "../stores/cameraStore";

export const fallenPodActions = createActions(() => ({
  /** The camera goes up to it, with a caption about what it left. */
  inspect: () => useCameraStore.setState({ sight: "fallenPod", cinematicMode: true }),

  /** Back to the player. */
  leave: () => useCameraStore.setState({ sight: null, cinematicMode: false }),
}));
