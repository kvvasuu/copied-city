import { createActions, Not } from "koota";
import { lerp, type Vec3 } from "math";
import { Vector3 } from "three";
import { combatActions } from "../combat/actions";
import { Destroyed, IsTower, Shards } from "../combat/traits";
import { characterStatus } from "../components/player/characterStatus";
import { kickUpDust } from "../components/player/dust";
import { IsLocked, Position, Velocity } from "../ecs/traits";
import { IsRunner, Wave } from "../enemies/traits";
import { useCameraStore } from "../stores/cameraStore";
import { saveResult } from "../stores/recordStore";
import { useStatusStore } from "../stores/statusStore";
import { BLASTS, SWEEP_SPEED, THROW_LIFT, THROW_RADIUS, THROW_SPEED } from "./config";

const away = new Vector3();

export const defeatActions = createActions((world) => {
  const getTower = () => world.queryFirst(IsTower)!.get(Position)!;

  /** A blast like the one of an enemy, `height` above something. Doesn't touch the player. */
  const blast = ({ x, z }: Vector3, height: number, radius: number) => {
    const length = 1.2 * radius;
    const shape = { radius, front: length, back: length, spin: 0 };
    const entity = combatActions(world).spawnTarget({ position: [x, 0, z], height, shape, health: 1, hitRadius: 0 });
    // Its pieces would have to come together first
    entity.get(Shards)!.appearedAt = -1e6;
    combatActions(world).destroy(entity, 1);
  };

  const raiseDust = ({ x, z }: Vector3, [right, height, ahead]: Vec3, size: number, duration: number) => {
    const from = { x: x + right, y: height, z: z + ahead };
    kickUpDust(from, { ...from, y: height + 1 }, size, duration);
  };

  return {
    /** The player can only watch from here on. */
    begin: () => {
      saveResult(world.get(Wave)!.number);
      world.queryFirst(IsLocked)?.remove(IsLocked);
      useCameraStore.setState({ cinematicMode: true });
      useStatusStore.setState({ controlsEnabled: false });
    },

    /** One of the blasts on the tower, each higher than the last. */
    blastTower: (index: number) => {
      const tower = getTower();
      const part = index / (BLASTS - 1);
      const side = Math.random() * 2 * Math.PI;
      // The tower gets thinner to the top
      const radius = lerp(2.5, 1, part);
      away.set(Math.sin(side), 0, Math.cos(side)).multiplyScalar(radius).add(tower);
      blast(away, lerp(1.5, 7, part), 0.4);
      combatActions(world).shake(tower, 1);
    },

    /** The tower falls apart, and takes the enemies with it. */
    collapse: () => {
      const tower = getTower();
      blast(tower, 2, 1.3);
      blast(tower, 5.5, 0.8);
      raiseDust(tower, [0, 0.3, 0], 6, 2.6);
      raiseDust(tower, [0, 3, 0], 3.5, 2);
      combatActions(world).shake(tower, 3, 1);

      for (const enemy of world.query(IsRunner, Not(Destroyed))) {
        combatActions(world).destroy(enemy);
        enemy.get(Velocity)!.subVectors(enemy.get(Position)!, tower).setY(0).setLength(SWEEP_SPEED);
      }

      away.subVectors(characterStatus.position, tower).setY(0);
      if (away.length() < THROW_RADIUS) characterStatus.blast.copy(away).setLength(THROW_SPEED).setY(THROW_LIFT);
    },

    /** What fell hits the ground. */
    land: () => {
      const tower = getTower();
      raiseDust(tower, [2.5, 0.2, 1.5], 3.5, 2);
      raiseDust(tower, [-2, 0.2, -2.5], 3.5, 2);
      combatActions(world).shake(tower, 1.5, 0.8);
    },
  };
});
