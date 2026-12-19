import { createActions, Not } from "koota";
import { Vector3 } from "three";
import { combatActions } from "../combat/actions";
import { Destroyed, DropChance, Sway } from "../combat/traits";
import { Interactable, Position } from "../ecs/traits";
import { itemActions } from "../items/actions";
import { IsHidden } from "../items/traits";
import { Time } from "../time/traits";
import {
  DUMMY_HEALTH,
  DUMMY_RADIUS,
  DUMMY_SHAPE,
  REWARD_POSITION,
  STAGES,
  TERMINAL_POSITION,
  type DummyConfig,
} from "./config";
import { IsDummy, IsTerminal, Training } from "./traits";

export const trainingActions = createActions((world) => {
  const spawnDummy = ({ position, height, way, leavesDrop }: DummyConfig) => {
    const dummy = combatActions(world).spawnTarget({
      position,
      height,
      shape: DUMMY_SHAPE,
      health: DUMMY_HEALTH,
      hitRadius: DUMMY_RADIUS,
    });
    dummy.add(IsDummy);
    if (way) dummy.add(Sway({ middle: new Vector3(...position), way: new Vector3(...way) }));
    if (leavesDrop) dummy.add(DropChance);
  };

  const begin = (stage: number) => {
    world.set(Training, { stage, since: world.get(Time)!.elapsed, learned: false });
    STAGES[stage].dummies.forEach(spawnDummy);
  };

  const end = () => {
    world.set(Training, { stage: null, since: 0, learned: false });
    world.queryFirst(IsTerminal)?.add(Interactable({ radius: 3 }));
  };

  return {
    /** Puts everything where the game starts, with the reward waiting for the first training. */
    reset: () => {
      world.query(IsDummy).destroyAll();
      if (!world.queryFirst(IsTerminal)) world.spawn(IsTerminal, Position(new Vector3(...TERMINAL_POSITION)));
      itemActions(world).spawnUpgrade(REWARD_POSITION);
      end();
    },

    start: () => {
      world.queryFirst(IsTerminal)?.remove(Interactable);
      begin(0);
    },

    /** Goes to the next stage. After the last one the reward shows up, if nobody has taken it yet. */
    advance: () => {
      const next = (world.get(Training)!.stage ?? 0) + 1;
      if (next < STAGES.length) return begin(next);
      end();
      const reward = world.queryFirst(IsHidden);
      if (reward) itemActions(world).reveal(reward);
    },

    leave: () => {
      world.query(IsDummy, Not(Destroyed)).forEach((dummy) => combatActions(world).destroy(dummy));
      end();
    },
  };
});
