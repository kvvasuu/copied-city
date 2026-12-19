import { createActions } from "koota";
import { useCameraStore } from "../stores/cameraStore";
import { IsLockCandidate, IsLocked } from "./traits";

export const targetingActions = createActions((world) => {
  /** Lets go of the locked target. */
  const release = () => world.queryFirst(IsLocked)?.remove(IsLocked);

  return {
    release,

    toggle: () => {
      const candidate = world.queryFirst(IsLockCandidate);
      if (world.queryFirst(IsLocked)) release();
      else if (candidate) {
        candidate.remove(IsLockCandidate);
        candidate.add(IsLocked);
        useCameraStore.setState({ zoomed: false });
      }
    },
  };
});
