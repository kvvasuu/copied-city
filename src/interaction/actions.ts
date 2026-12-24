import { impulseField, ImpulseShapes } from "@pmndrs/klipp";
import { createActions } from "koota";
import { Position } from "../ecs/traits";
import { fallenPodActions } from "../fallenPod/actions";
import { IsFallenPod } from "../fallenPod/traits";
import { afterSeconds } from "../gameClock";
import { itemActions } from "../items/actions";
import { UPGRADE_TIME } from "../items/config";
import { IsPickable } from "../items/traits";
import { playSound } from "../sound/sounds";
import { useCameraStore } from "../stores/cameraStore";
import { trainingActions } from "../training/actions";
import { IsTerminal } from "../training/traits";
import { wreckActions } from "../wreck/actions";
import { Wreck } from "../wreck/traits";
import { CameraShot, IsFocused } from "./traits";

/** How long the camera has to get to its shot before the item disappears, in seconds. */
const SHOT_DELAY = 1;

export const interactionActions = createActions((world) => ({
  /** Uses what the player is next to, or stops looking at it. */
  interact: () => {
    if (useCameraStore.getState().sight === "fallenPod") {
      fallenPodActions(world).leave();
      return;
    }

    const entity = world.queryFirst(IsFocused);
    if (!entity) return;
    entity.remove(IsFocused);

    const shot = entity.get(CameraShot);
    if (shot) {
      const { x, y, z } = entity.get(Position)!;
      useCameraStore.setState({ cameraTarget: [x, y + shot.height, z], cinematicMode: true });
      // Until the item is gone
      afterSeconds(SHOT_DELAY + UPGRADE_TIME, () =>
        useCameraStore.setState({ cameraTarget: null, cinematicMode: false }),
      );
    }

    if (entity.has(IsTerminal)) trainingActions(world).start();
    if (entity.has(IsFallenPod)) fallenPodActions(world).inspect();
    if (entity.has(Wreck)) wreckActions(world).wake(entity);

    if (entity.has(IsPickable)) {
      const position = entity.get(Position)!.toArray();
      const delay = shot ? SHOT_DELAY : 0;
      itemActions(world).pickUp(entity, delay);
      afterSeconds(delay, () => {
        impulseField.generate({ position, shape: ImpulseShapes.explosion, duration: 0.8 });
        playSound("pickup");
      });
    }
  },
}));
