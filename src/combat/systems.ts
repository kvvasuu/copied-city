import { createQuery, Global, R, Self, type World } from "koota";
import { Ray } from "three";
import { characterStatus, distanceToPlayer } from "../components/player/characterStatus";
import { COUNT, SPEED, starts, ways } from "../components/shooting/shooting";
import { Lockable, Position, Velocity } from "../ecs/traits";
import { Time } from "../time/traits";
import { getUpgradeValue } from "../upgrades/values";
import { combatActions } from "./actions";
import castHittables from "./castHittables";
import { RAM_DISTANCE, SWAY_SPEED } from "./config";
import { Destroyed, Sway } from "./traits";

const ray = new Ray();

export function sway(world: World) {
  world.query(R(Sway, Position, Velocity, Global(Time))).each(({ middle, way }, position, velocity, { elapsed }) => {
    const phase = elapsed * SWAY_SPEED;
    position.copy(middle).addScaledVector(way, Math.sin(phase));
    velocity.copy(way).multiplyScalar(SWAY_SPEED * Math.cos(phase));
  });
}

const rammable = createQuery(R(Position, Lockable), Self);

/** A dash destroys what is in its way. */
export function ramTargets(world: World) {
  if (!characterStatus.dashing) return;

  world.query(rammable).each((position, { height }, entity) => {
    if (distanceToPlayer(position, height / 2) < RAM_DISTANCE) combatActions(world).ram(entity, characterStatus.linvel);
  });
}

/** Stops the shots that got to something since the last frame, and takes `Health` from it. */
export function landShots(world: World) {
  const { delta, elapsed } = world.get(Time)!;

  for (let shot = 0; shot < COUNT; shot++) {
    const travelled = (elapsed - starts.getW(shot)) * SPEED;
    const before = travelled - delta * SPEED;
    const end = ways.getW(shot);
    if (before >= end) continue;

    ray.origin.fromBufferAttribute(starts, shot);
    ray.direction.fromBufferAttribute(ways, shot);
    const { entity, distance } = castHittables(world, ray.recast(before), Math.min(travelled, end) - before);
    if (!entity) continue;

    // The shader draws the burst there
    ways.setW(shot, before + distance);
    ways.needsUpdate = true;
    combatActions(world).hit(entity, getUpgradeValue(world, "damage"));
  }
}

/** Moves what falls apart, and takes it out of the world after that. */
export function updateDestroyed(world: World) {
  world.query(R(Position, Velocity, Destroyed, Global(Time)), Self).each((position, velocity, { end }, time, entity) => {
    position.addScaledVector(velocity, time.delta);
    if (time.elapsed >= end) entity.destroy();
  });
}
