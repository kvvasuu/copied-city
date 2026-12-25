import { Vector2 } from "three";
import { useStatusStore } from "../stores/statusStore";

const createInput = () => ({
  /** How far the stick is pushed to the right and ahead, 1 at most. */
  stick: new Vector2(),
  dash: false,
  jump: false,
});

/** What the thumbs do on a touch screen, also while the player has no control. `useThumbs` writes it. */
export const touchInput = createInput();

const nothing = createInput();

/** What of it counts now. */
export const readTouchInput = () => (useStatusStore.getState().controlsEnabled ? touchInput : nothing);
