import { Not, system, type World } from "koota";
import { vec3 } from "math";
import { Armored } from "../combat/traits";
import { IsDrop, PickedUp } from "../items/traits";
import { characterStatus } from "../player/characterStatus";
import { useStatusStore } from "../stores/statusStore";
import { IsLocked } from "../targeting/traits";
import { Time } from "../time/traits";
import { trainingActions } from "./actions";
import { LEAVE_DISTANCE, READ_TIME, STAGES, TERMINAL_POSITION, type Lesson } from "./config";
import { IsDummy, Training } from "./traits";

const player = vec3.create();

const isLearned: Record<Lesson, (world: World, since: number) => boolean> = {
  shoot: () => useStatusStore.getState().firing,
  // The drop can be picked up before the player has read what it is
  collect: (world, since) =>
    !world.queryFirst(IsDrop, Not(PickedUp)) && world.get(Time)!.elapsed > since + READ_TIME,
  lock: (world) => !!world.queryFirst(IsLocked),
  dash: (world) => !world.queryFirst(IsDummy, Armored),
};

export const updateTraining = system((world) => {
  const { stage, since, learned } = world.get(Training)!;
  if (stage === null) return;

  if (vec3.distance(characterStatus.position.toArray(player), TERMINAL_POSITION) > LEAVE_DISTANCE) {
    trainingActions(world).leave();
    return;
  }

  const { lesson, dummies } = STAGES[stage];
  if (!learned && isLearned[lesson](world, since)) world.set(Training, { stage, since, learned: true });

  // The ones that fall apart count too, so the next ones don't come at once
  if (world.queryFirst(IsDummy)) return;
  if (dummies.length > 0 || learned) trainingActions(world).advance();
});
