import { createActions } from "koota";
import { lerp, type Vec3 } from "math";
import { Vector3 } from "three";
import { combatActions } from "../combat/actions";
import { throwDebris } from "../debris/bursts";
import { PUSH, REACH, SPEED, TOWER_PIECES } from "../debris/config";
import { Position } from "../ecs/traits";
import { kickUpDust } from "../effects/dust";
import { enemyActions } from "../enemies/actions";
import { playerActions } from "../player/actions";
import { characterStatus } from "../player/characterStatus";
import { playSound } from "../sound/sounds";
import { getTower } from "../tower/values";
import { BLASTS, SWEEP_SPEED, THROW_LIFT, THROW_RADIUS, THROW_SPEED } from "./config";

/** Of the part of the tower that debris comes from, in meters. */
const TOWER_HEIGHT = 8;

const away = new Vector3();

export const defeatActions = createActions((world) => {
  const getPosition = () => getTower(world).get(Position)!;

  const raiseDust = ({ x, z }: Vector3, [right, height, ahead]: Vec3, size: number, duration: number) => {
    const from = { x: x + right, y: height, z: z + ahead };
    kickUpDust(from, { ...from, y: height + 1 }, size, duration);
  };

  return {
    begin: () => playerActions(world).watch(),

    /** One of the blasts on the tower, each higher than the last. */
    blastTower: (index: number) => {
      const tower = getPosition();
      const part = index / (BLASTS - 1);
      const side = Math.random() * 2 * Math.PI;
      // The tower gets thinner to the top
      const radius = lerp(2.5, 1, part);
      away.set(Math.sin(side), 0, Math.cos(side)).multiplyScalar(radius).add(tower);
      combatActions(world).blast(away, lerp(1.5, 7, part), 0.4);
      combatActions(world).shake(tower, 1);
    },

    /** The tower falls apart, and takes the enemies with it. Its sound has the landing in it too. */
    collapse: () => {
      const tower = getPosition();
      playSound("collapse", tower);
      combatActions(world).blast(tower, 2, 1.3);
      combatActions(world).blast(tower, 5.5, 0.8);
      throwDebris({
        origin: tower.clone().setY(TOWER_HEIGHT / 2),
        spread: new Vector3(1.2, TOWER_HEIGHT / 2, 1.2),
        velocity: new Vector3(),
        amount: TOWER_PIECES,
        speed: SPEED.tower,
        reach: REACH.tower,
        push: PUSH.burst,
        isLight: true,
      });
      raiseDust(tower, [0, 0.3, 0], 6, 2.6);
      raiseDust(tower, [0, 3, 0], 3.5, 2);
      combatActions(world).shake(tower, 3, 1);

      enemyActions(world).sweep(tower, SWEEP_SPEED);

      away.subVectors(characterStatus.position, tower).setY(0);
      if (away.length() < THROW_RADIUS) characterStatus.blast.copy(away).setLength(THROW_SPEED).setY(THROW_LIFT);
    },

    /** What fell hits the ground. */
    land: () => {
      const tower = getPosition();
      raiseDust(tower, [2.5, 0.2, 1.5], 3.5, 2);
      raiseDust(tower, [-2, 0.2, -2.5], 3.5, 2);
      combatActions(world).shake(tower, 1.5, 0.8);
    },
  };
});
