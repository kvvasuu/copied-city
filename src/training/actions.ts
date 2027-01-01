import { createActions, Not } from "koota";
import { Vector3 } from "three";
import { combatActions } from "../combat/actions";
import { Destroyed, DropChance, Sway } from "../combat/traits";
import { Position } from "../ecs/traits";
import { Interactable } from "../interaction/traits";
import { playSound } from "../sound/sounds";
import { Time } from "../time/traits";
import {
  DUMMY_ARMOR,
  DUMMY_HEALTH,
  DUMMY_RADIUS,
  DUMMY_SHAPE,
  STAGES,
  TERMINAL_POSITION,
  type DummyConfig,
} from "./config";
import { IsDummy, IsTerminal, Training } from "./traits";

export const trainingActions = createActions((world) => {
  const spawnDummy = ({ position, height, way, leavesDrop, armored }: DummyConfig) => {
    const dummy = combatActions(world).spawnTarget({
      position,
      height,
      shape: DUMMY_SHAPE,
      armor: armored ? DUMMY_ARMOR : undefined,
      health: DUMMY_HEALTH,
      hitRadius: DUMMY_RADIUS,
    });
    dummy.add(IsDummy);
    if (way) dummy.add(Sway({ middle: new Vector3(...position), way: new Vector3(...way), since: 0 }));
    if (leavesDrop) dummy.add(DropChance);
  };

  const begin = (stage: number) => {
    world.set(Training, { stage, since: world.get(Time)!.elapsed, learned: false });
    STAGES[stage].dummies.forEach(spawnDummy);
    playSound("terminal");
  };

  const end = () => {
    world.set(Training, { stage: null, since: 0, learned: false });
    world.queryFirst(IsTerminal)?.add(Interactable({ radius: 3 }));
  };

  return {
    /** Puts everything where the game starts. */
    reset: () => {
      world.query(IsDummy).destroy("all");
      if (!world.queryFirst(IsTerminal)) world.spawn(IsTerminal, Position(new Vector3(...TERMINAL_POSITION)));
      end();
    },

    start: () => {
      world.queryFirst(IsTerminal)?.remove(Interactable);
      begin(0);
    },

    /** Goes to the next stage, or ends the training after the last one. */
    advance: () => {
      const next = (world.get(Training)!.stage ?? 0) + 1;
      if (next < STAGES.length) begin(next);
      else end();
    },

    leave: () => {
      world.query(IsDummy, Not(Destroyed)).forEach((dummy) => combatActions(world).destroy(dummy));
      end();
    },
  };
});
