import { impulseField, ImpulseShapes } from "@pmndrs/klipp";
import { createActions, type Entity } from "koota";
import { vec3, type Vec3 } from "math";
import { Vector3 } from "three";
import { Position, Velocity } from "../ecs/traits";
import { itemActions } from "../items/actions";
import { playerActions } from "../player/actions";
import { characterStatus } from "../player/characterStatus";
import { playSound } from "../sound/sounds";
import { useRecordStore } from "../stores/recordStore";
import { IsLockCandidate, IsLocked, Lockable } from "../targeting/traits";
import { Time } from "../time/traits";
import { getSpeed } from "../time/values";
import { getUpgradeValue } from "../upgrades/values";
import {
  ARMOR_PUSH,
  BLAST_LIFT,
  BLAST_RADIUS,
  BLAST_SPEED,
  DESTROY_TIME,
  RAM_PUSH,
  RAM_THROW,
  RECOIL_LIFT,
  RECOIL_SPEED,
  STAGGER_TIME,
  STURDY_PITCH,
} from "./config";
import { findTouch } from "./solids";
import {
  Armored,
  Destroyed,
  DropChance,
  HasModel,
  Health,
  Hittable,
  LastHit,
  LostPieces,
  Shards,
  Solid,
  Staggered,
  Sturdy,
  Sway,
  type ShardsShape,
} from "./traits";

interface TargetConfig {
  /** On the ground under it, where its drop lands. */
  position: Vec3;
  /** Of its middle over the ground, in meters. */
  height: number;
  shape: ShardsShape;
  heading?: number;
  tilt?: number;
  armor?: ShardsShape;
  health: number;
  /** Of the ball around its middle that shots hit. */
  hitRadius: number;
}

const away = new Vector3();

export const combatActions = createActions((world) => {
  /** Lets the armor of something fall apart on its own, with this `velocity`. */
  const dropArmor = (entity: Entity, velocity?: Vector3) => {
    const { elapsed } = world.get(Time)!;
    const { shape } = entity.get(Armored)!;
    entity.remove(Armored);
    if (entity.has(HasModel)) return;
    world.spawn(
      Destroyed({ start: elapsed, end: elapsed + DESTROY_TIME, blast: 0, reach: 0 }),
      LastHit,
      LostPieces,
      Position(entity.get(Position)!.clone()),
      Shards({ ...entity.get(Shards)!, shape, isArmor: true }),
      Velocity(velocity?.clone() ?? new Vector3()),
    );
  };

  /** Lets something fall apart where it is. Shots and the lock don't see it any more. */
  const destroy = (entity: Entity, blast = 0, reach = 0) => {
    const { elapsed } = world.get(Time)!;
    if (entity.has(Armored)) dropArmor(entity);
    entity.get(Velocity)!.set(0, 0, 0);
    entity.remove(Hittable, Lockable, IsLocked, IsLockCandidate, Sway);
    entity.add(Destroyed({ start: elapsed, end: elapsed + DESTROY_TIME, blast, reach }));
    playSound("explosion", entity.get(Position)!);
  };

  /**
   * Shakes the cameras, less the farther they are and the slower the time is. With a `strength` of 1 as hard as the
   * taking of an upgrade.
   */
  const shake = (position: Vector3, strength: number, duration = 0.5) =>
    impulseField.generate({
      position: position.toArray(),
      shape: (t) => strength * getSpeed(world) * ImpulseShapes.explosion(t),
      duration,
      radius: 5,
      dissipationDistance: 25,
    });

  /** Lets as many pieces fall off as the `part` of its `Health` that it has lost. */
  const losePieces = (entity: Entity, part: number) => {
    const { elapsed } = world.get(Time)!;
    const { at } = entity.get(LostPieces)!;
    for (let i = 0; i < Math.floor(part * at.length); i++) at[i] = Math.min(at[i], elapsed);
  };

  /** Takes `damage` from the `Health` of something, and pieces with it. With none left it falls apart and can leave a drop. */
  const hit = (entity: Entity, damage: number) => {
    entity.get(LastHit)!.time = world.get(Time)!.elapsed;

    const { value, max } = entity.get(Health)!;
    entity.set(Health, { value: Math.max(value - damage, 0), max });
    if (value > damage) return losePieces(entity, 1 - (value - damage) / max);

    const reach = getUpgradeValue(world, "chainReaction");
    destroy(entity, reach > 0 ? 1 : 0, reach);
    const position = entity.get(Position)!;
    shake(position, 0.6);
    if (Math.random() < (entity.get(DropChance)?.value ?? 0)) {
      itemActions(world).spawnDrop(position);
    }
  };

  /** Breaks the armor of something and pushes it back. For a moment it can't do anything, so its next shot waits. */
  const breakArmor = (entity: Entity, push: Vector3) => {
    const { elapsed } = world.get(Time)!;
    const sturdy = entity.get(Sturdy);
    const time = sturdy?.staggerTime ?? STAGGER_TIME;
    dropArmor(entity, push);
    entity.get(Shards)!.firesAt += time;
    entity.get(LastHit)!.time = elapsed;
    entity.add(Staggered({ push: sturdy ? new Vector3() : push.clone(), end: elapsed + time }));
    shake(entity.get(Position)!, 1);
    playSound("armor", entity.get(Position)!, 1, sturdy ? STURDY_PITCH : 1);
  };

  /** Lets the player bounce away `from` something, which ends the dash. */
  const bouncePlayer = (from: Vector3) => {
    away.subVectors(characterStatus.position, from).setY(0);
    characterStatus.recoil.copy(away).setLength(RECOIL_SPEED).setY(RECOIL_LIFT);
    characterStatus.dashing = false;
  };

  /** Something that the player can shoot and lock on. */
  const spawnTarget = (config: TargetConfig) => {
    const { position, height, shape, heading = 0, tilt = 0, armor, health, hitRadius } = config;
    const { elapsed } = world.get(Time)!;
    const target = world.spawn(
      Health({ value: health, max: health }),
      Hittable({ radius: hitRadius, hitBy: -1e6 }),
      LastHit,
      Lockable({ height: 2 * height }),
      LostPieces,
      Position(new Vector3(...position)),
      Shards({ shape, height, heading, tilt, appearedAt: elapsed, firesAt: 1e6, isArmor: false }),
      Velocity,
    );
    if (armor) target.add(Armored({ shape: armor, closedAt: elapsed }));
    return target;
  };

  return {
    shake,
    hit,
    breakArmor,
    bouncePlayer,
    spawnTarget,
    destroy,

    /** A blast like the one of an enemy, `height` above something. Doesn't touch the player. */
    blast: ({ x, z }: Vector3, height: number, radius: number) => {
      const length = 1.2 * radius;
      const shape = { radius, front: length, back: length, spin: 0 };
      const entity = spawnTarget({ position: [x, 0, z], height, shape, health: 1, hitRadius: 0 });
      // Its pieces would have to come together first
      entity.get(Shards)!.appearedAt = -1e6;
      destroy(entity, 1);
    },

    /** Blows something up. That throws the player away from it and takes its energy, except in a dash. */
    explode: (entity: Entity) => {
      destroy(entity, 1);
      const position = entity.get(Position)!;
      shake(position, 1, 0.6);

      away.subVectors(characterStatus.position, position).setY(0);
      if (characterStatus.dashing || away.lengthSq() > BLAST_RADIUS ** 2) return;
      characterStatus.blast.copy(away).setLength(BLAST_SPEED).setY(BLAST_LIFT);
      playerActions(world).loseEnergy();
    },

    /**
     * Destroys something that the player dashes into with this `velocity`, and throws its pieces ahead. If it has
     * armor, only that breaks, and the player bounces off. The same from something sturdy, which loses some life.
     */
    ram: (entity: Entity, velocity: Vector3) => {
      const sturdy = entity.get(Sturdy);
      const position = entity.get(Position)!;
      const box = entity.get(Solid);
      const from = box ? findTouch(position, entity.get(Shards)!.heading, box).from : position;
      if (entity.has(Armored)) {
        breakArmor(entity, away.copy(velocity).setY(0).multiplyScalar(ARMOR_PUSH));
        bouncePlayer(from);
        useRecordStore.setState({ armorBroken: true });
      } else if (sturdy) {
        bouncePlayer(from);
        hit(entity, sturdy.ramDamage);
      } else {
        hit(entity, Infinity);
        entity.get(Velocity)!.copy(velocity).multiplyScalar(RAM_THROW);
      }
      // Something sturdy stays in front of the player, who could ram it again and again
      const resets = !(sturdy && characterStatus.freeDash);
      if (resets && getUpgradeValue(world, "dashReset") > 0) characterStatus.dashReset = true;
      const push = velocity.toArray();
      impulseField.generate({
        position: position.toArray(),
        direction: vec3.scale(push, push, RAM_PUSH),
        duration: 0.25,
      });
    },
  };
});
