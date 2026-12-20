import { createActions } from "koota";
import { combatActions } from "../combat/actions";
import { Position } from "../ecs/traits";
import { kickUpDust } from "../effects/dust";
import { playerActions } from "../player/actions";
import { playSound } from "../sound/sounds";
import { useCameraStore } from "../stores/cameraStore";
import { saveResult } from "../stores/recordStore";
import { useStatusStore } from "../stores/statusStore";
import { Time } from "../time/traits";
import { getTower } from "../tower/values";
import { LAST_WAVE } from "./config";
import { Victory } from "./traits";

export const victoryActions = createActions((world) => ({
  reset: () => world.set(Victory, { stage: null, at: 1e6, leftAt: 1e6 }),

  win: () => {
    saveResult(LAST_WAVE);
    playerActions(world).watch();
    world.set(Victory, { stage: "won", at: world.get(Time)!.elapsed, leftAt: 1e6 });
  },

  /** The tower gathers light. Its sound goes on to the end of `flare`. */
  charge: () => {
    world.set(Victory, { ...world.get(Victory)!, stage: "charging" });
    playSound("victory");
  },

  /** All of it bursts out. */
  flare: () => {
    world.set(Victory, { ...world.get(Victory)!, stage: "saved" });
    const tower = getTower(world).get(Position)!;
    const { x, z } = tower;
    combatActions(world).shake(tower, 3, 1);
    kickUpDust({ x, y: 0.3, z }, { x, y: 1, z }, 7, 2);
  },

  /** Gives the game back to the player, for as many more waves as the tower lasts. */
  keepGoing: () => {
    world.set(Victory, { ...world.get(Victory)!, stage: "leaving", leftAt: world.get(Time)!.elapsed });
    useCameraStore.setState({ cinematicMode: false });
    useStatusStore.setState({ page: null });
  },

  finish: () => world.set(Victory, { ...world.get(Victory)!, stage: "over" }),
}));
