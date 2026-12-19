import { createQuery, Global, Not, R, Self, system } from "koota";
import { Vector3 } from "three";
import { Position, Velocity } from "../ecs/traits";
import { characterStatus, distanceToPlayer } from "../player/characterStatus";
import { Lockable } from "../targeting/traits";
import { Time } from "../time/traits";
import { combatActions } from "./actions";
import {
  ARMOR_BLAST_PUSH,
  CHAIN_SPEED,
  RAM_DISTANCE,
  SOLID_DISTANCE,
  SOLID_RAM_DISTANCE,
  STAGGER_TIME,
  SWAY_SPEED,
} from "./config";
import { findTouch } from "./solids";
import { Armored, Destroyed, Hittable, Shards, Solid, Staggered, Sturdy, Sway } from "./traits";

const swaying = createQuery(R(Sway, Position, Velocity, Global(Time)));

export const sway = system((world) => {
  world.query(swaying).each(({ middle, way, since }, position, velocity, { elapsed }) => {
    const phase = (elapsed - since) * SWAY_SPEED;
    position.copy(middle).addScaledVector(way, Math.sin(phase));
    velocity.copy(way).multiplyScalar(SWAY_SPEED * Math.cos(phase));
  });
});

const staggered = createQuery(R(Position, Velocity, Staggered, Global(Time)), Not(Destroyed), Self);

/** Pushes back what a ram or a blast has taken the armor from, slower and slower. */
export const moveStaggered = system((world) => {
  world.query(staggered).each((position, velocity, { push, end }, { delta, elapsed }, entity) => {
    velocity.copy(push).multiplyScalar(Math.max(end - elapsed, 0) / STAGGER_TIME);
    position.addScaledVector(velocity, delta);
    if (elapsed >= end) entity.remove(Staggered);
  });
});

const solids = createQuery(R(Position, Shards, Solid), Not(Destroyed));

/** The player bounces off what is solid, also without its armor. */
export const touchSolids = system((world) => {
  if (characterStatus.dashing) return;
  world.query(solids).each((position, { heading }, box) => {
    const { distance, from } = findTouch(position, heading, box);
    if (distance < SOLID_DISTANCE) combatActions(world).bouncePlayer(from);
  });
});

const rammable = createQuery(R(Position, Lockable, Shards), Hittable, Self);

/** A dash destroys what is in its way. */
export const ramTargets = system((world) => {
  if (!characterStatus.dashing) return;

  world.query(rammable).each((position, { height }, { heading }, _, entity) => {
    const box = entity.get(Solid);
    const isClose = box
      ? findTouch(position, heading, box).distance < SOLID_RAM_DISTANCE
      : distanceToPlayer(position, height / 2) < RAM_DISTANCE;
    if (isClose) combatActions(world).ram(entity, characterStatus.linvel);
  });
});

const blasts = createQuery(R(Position, Destroyed, Global(Time)));
const breakable = createQuery(R(Position), Hittable, Not(Sturdy), Self);
const push = new Vector3();

/** What blows up with a `reach` destroys the others around it, the closest first. Armor saves them once. */
export const spreadBlasts = system((world) => {
  world.query(blasts).each((middle, { start, reach }, { delta, elapsed }) => {
    const spread = (elapsed - start) * CHAIN_SPEED;
    if (spread - delta * CHAIN_SPEED > reach) return;

    world.query(breakable).each((position, _, entity) => {
      if (position.distanceTo(middle) >= Math.min(spread, reach)) return;
      if (entity.has(Armored)) {
        combatActions(world).breakArmor(entity, push.subVectors(position, middle).setY(0).setLength(ARMOR_BLAST_PUSH));
      } else if (!entity.has(Staggered)) combatActions(world).hit(entity, Infinity);
    });
  });
});

const destroyed = createQuery(R(Position, Velocity, Destroyed, Global(Time)), Self);

/** Moves what falls apart, and takes it out of the world after that. */
export const updateDestroyed = system((world) => {
  world.query(destroyed).each((position, velocity, { end }, time, entity) => {
    position.addScaledVector(velocity, time.delta);
    if (time.elapsed >= end) entity.destroy();
  });
});
