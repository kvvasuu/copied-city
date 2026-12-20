import { createActions } from "koota";
import { playSound } from "../sound/sounds";
import { useCameraStore } from "../stores/cameraStore";
import { IsLockCandidate, IsLocked } from "./traits";

export const targetingActions = createActions((world) => {
  /** Lets go of the locked target. */
  const release = () => world.queryFirst(IsLocked)?.remove(IsLocked);

  return {
    release,

    toggle: () => {
      const candidate = world.queryFirst(IsLockCandidate);
      if (world.queryFirst(IsLocked)) {
        release();
        playSound("lock", undefined, 0.6, 0.8);
      } else if (candidate) {
        candidate.remove(IsLockCandidate);
        candidate.add(IsLocked);
        playSound("lock");
        useCameraStore.setState({ zoomed: false });
      }
    },
  };
});
