import { createQuery, Global, Not, R, Self, type World } from "koota";
import { Ray, Vector3 } from "three";
import { characterStatus, distanceToPlayer } from "../components/player/characterStatus";
import { COUNT, deflect, SPEED, starts, ways } from "../components/shooting/shooting";
import { Lockable, Position, Velocity } from "../ecs/traits";
import { Time } from "../time/traits";
import { getUpgradeValue } from "../upgrades/values";
import { combatActions } from "./actions";
import castHittables from "./castHittables";
import { ARMOR_BLAST_PUSH, CHAIN_SPEED, RAM_DISTANCE, STAGGER_TIME, SWAY_SPEED } from "./config";
import { Armored, Destroyed, HasDeflected, Hittable, Staggered, Sway } from "./traits";

const ray = new Ray();
const push = new Vector3();

export function sway(world: World) {
  world.query(R(Sway, Position, Velocity, Global(Time))).each(({ middle, way, since }, position, velocity, { elapsed }) => {
    const phase = (elapsed - since) * SWAY_SPEED;
    position.copy(middle).addScaledVector(way, Math.sin(phase));
    velocity.copy(way).multiplyScalar(SWAY_SPEED * Math.cos(phase));
  });
}

const staggered = createQuery(R(Position, Velocity, Staggered, Global(Time)), Not(Destroyed), Self);

/** Pushes back what a ram or a blast has taken the armor from, slower and slower. */
export function moveStaggered(world: World) {
  world.query(staggered).each((position, velocity, { push, end }, { delta, elapsed }, entity) => {
    velocity.copy(push).multiplyScalar(Math.max(end - elapsed, 0) / STAGGER_TIME);
    position.addScaledVector(velocity, delta);
    if (elapsed >= end) entity.remove(Staggered);
  });
}

const targets = createQuery(R(Position, Lockable), Self);

/** A dash destroys what is in its way. */
export function ramTargets(world: World) {
  if (!characterStatus.dashing) return;

  world.query(targets).each((position, { height }, entity) => {
    if (distanceToPlayer(position, height / 2) < RAM_DISTANCE) combatActions(world).ram(entity, characterStatus.linvel);
  });
}

/**
 * Lets the shots hit what they got to since the last frame. They stop there, or go on once they are piercing. Off armor
 * they only bounce.
 */
export function landShots(world: World) {
  const { delta, elapsed } = world.get(Time)!;
  const damage = getUpgradeValue(world, "damage");
  const piercing = getUpgradeValue(world, "piercing") > 0;

  for (let shot = 0; shot < COUNT; shot++) {
    const firedAt = starts.getW(shot);
    const travelled = (elapsed - firedAt) * SPEED;
    const before = travelled - delta * SPEED;
    const end = ways.getW(shot);
    if (before >= end) continue;

    ray.origin.fromBufferAttribute(starts, shot);
    ray.direction.fromBufferAttribute(ways, shot);
    ray.recast(before);
    // In one frame a piercing shot can get to more than one
    do {
      const { entity, distance } = castHittables(world, ray, Math.min(travelled, end) - before, firedAt);
      if (!entity) break;
      if (entity.has(Armored)) {
        deflect(shot, before + distance, entity);
        entity.add(HasDeflected);
        break;
      }
      entity.get(Hittable)!.hitBy = firedAt;
      combatActions(world).hit(entity, damage);
      if (!piercing) {
        // The shader draws the burst there
        ways.setW(shot, before + distance);
        ways.needsUpdate = true;
      }
    } while (piercing);
  }
}

const destroyed = createQuery(R(Position, Destroyed, Global(Time)));

/** What blows up with a `reach` destroys the others around it, the closest first. Armor saves them once. */
export function spreadBlasts(world: World) {
  world.query(destroyed).each((middle, { start, reach }, { delta, elapsed }) => {
    const spread = (elapsed - start) * CHAIN_SPEED;
    if (spread - delta * CHAIN_SPEED > reach) return;

    world.query(targets).each((position, _, entity) => {
      if (position.distanceTo(middle) >= Math.min(spread, reach)) return;
      if (entity.has(Armored)) {
        combatActions(world).breakArmor(entity, push.subVectors(position, middle).setY(0).setLength(ARMOR_BLAST_PUSH));
      } else if (!entity.has(Staggered)) combatActions(world).hit(entity, Infinity);
    });
  });
}

/** Moves what falls apart, and takes it out of the world after that. */
export function updateDestroyed(world: World) {
  world.query(R(Position, Velocity, Destroyed, Global(Time)), Self).each((position, velocity, { end }, time, entity) => {
    position.addScaledVector(velocity, time.delta);
    if (time.elapsed >= end) entity.destroy();
  });
}
