import { createAdded, query, R, system } from "koota";
import { Vector3 } from "three";
import { Destroyed, Shards } from "../combat/traits";
import { Position, Velocity } from "../ecs/traits";
import { throwDebris } from "./bursts";
import { PIECES, PUSH, REACH, SPEED } from "./config";

const Added = createAdded();
const justDestroyed = query(R(Position, Velocity, Shards, Destroyed), Added(Destroyed));

/** What falls apart leaves pieces that stay on the ground. */
export const leaveDebris = system((world) => {
  world.query(justDestroyed).each((position, velocity, { shape, height, isArmor }, { blast }) => {
    const kind = blast ? "blast" : "shot";
    throwDebris({
      origin: position.clone().setY(position.y + height),
      spread: new Vector3().setScalar(shape.radius / 2),
      velocity: velocity.clone(),
      amount: Math.round(PIECES * (2 * shape.radius) ** 1.5),
      speed: SPEED[kind],
      reach: REACH[kind],
      push: PUSH.burst,
      isLight: isArmor,
    });
  });
});
