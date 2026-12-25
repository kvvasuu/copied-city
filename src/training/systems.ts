import { createQuery, Not, R, Self, system, type World } from "koota";
import { vec3 } from "math";
import { combatActions } from "../combat/actions";
import { Armored, Destroyed } from "../combat/traits";
import { IS_TOUCH } from "../device";
import { Position } from "../ecs/traits";
import { IsDrop, PickedUp } from "../items/traits";
import { characterStatus, distanceToPlayer } from "../player/characterStatus";
import { useStatusStore } from "../stores/statusStore";
import { IsLocked, Lockable } from "../targeting/traits";
import { Time } from "../time/traits";
import { trainingActions } from "./actions";
import {
  ARMOR_TOUCH_DISTANCE,
  LEAVE_DISTANCE,
  READ_TIME,
  STAGES,
  TERMINAL_POSITION,
  TOUCH_DISTANCE,
  type Lesson,
} from "./config";
import { IsDummy, Training } from "./traits";

const player = vec3.create();

const hasRead = (world: World, since: number) => world.get(Time)!.elapsed > since + READ_TIME;

const isLearned: Record<Lesson, (world: World, since: number) => boolean> = {
  // With fingers it starts on its own
  shoot: (world, since) => useStatusStore.getState().firing && (!IS_TOUCH || hasRead(world, since)),
  // The drop can be picked up before the player has read what it is
  collect: (world, since) => !world.queryFirst(IsDrop, Not(PickedUp)) && hasRead(world, since),
  lock: (world) => !!world.queryFirst(IsLocked),
  dash: (world) => !world.queryFirst(IsDummy, Armored),
};

const solids = createQuery(R(Position, Lockable), IsDummy, Not(Destroyed), Self);

/** The player bounces off the dummies, like off the heavy enemies. */
export const touchDummies = system((world) => {
  if (characterStatus.dashing) return;
  world.query(solids).each((position, { height }, dummy) => {
    const reach = dummy.has(Armored) ? ARMOR_TOUCH_DISTANCE : TOUCH_DISTANCE;
    if (distanceToPlayer(position, height / 2) < reach) combatActions(world).bouncePlayer(position);
  });
});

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
