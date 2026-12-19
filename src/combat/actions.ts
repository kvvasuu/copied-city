import { impulseField, ImpulseShapes } from "@pmndrs/klipp";
import { createActions, type Entity } from "koota";
import { vec3, type Vec3 } from "math";
import { Vector3 } from "three";
import { characterStatus } from "../components/player/characterStatus";
import { IsLockCandidate, IsLocked, Lockable, Position, Velocity } from "../ecs/traits";
import { itemActions } from "../items/actions";
import { playerActions } from "../player/actions";
import { useRecordStore } from "../stores/recordStore";
import { Time } from "../time/traits";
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
  WAVE_REPAIR,
} from "./config";
import {
  Armored,
  Destroyed,
  DropChance,
  Health,
  Hittable,
  Hologram,
  IsTower,
  LastHit,
  LostPieces,
  Shards,
  Staggered,
  Sway,
  type ShardsShape,
} from "./traits";
import { isTowerLost } from "./values";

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
  };

  /** Shakes the cameras, less the farther they are. With a `strength` of 1 as hard as the taking of an upgrade. */
  const shake = (position: Vector3, strength: number, duration = 0.5) =>
    impulseField.generate({
      position: position.toArray(),
      shape: (t) => strength * ImpulseShapes.explosion(t),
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
    dropArmor(entity, push);
    entity.get(Shards)!.firesAt += STAGGER_TIME;
    entity.get(LastHit)!.time = elapsed;
    entity.add(Staggered({ push: push.clone(), end: elapsed + STAGGER_TIME }));
    shake(entity.get(Position)!, 1);
  };

  /** Lets the player bounce off something, which ends the dash. */
  const bouncePlayer = (position: Vector3) => {
    away.subVectors(characterStatus.position, position).setY(0);
    characterStatus.recoil.copy(away).setLength(RECOIL_SPEED).setY(RECOIL_LIFT);
    characterStatus.dashing = false;
  };

  return {
    shake,
    hit,
    breakArmor,
    bouncePlayer,

    /** Something that the player can shoot and lock on. */
    spawnTarget: ({ position, height, shape, heading = 0, tilt = 0, armor, health, hitRadius }: TargetConfig) => {
      const target = world.spawn(
        Health({ value: health, max: health }),
        Hittable({ radius: hitRadius, hitBy: -1e6 }),
        LastHit,
        Lockable({ height: 2 * height }),
        LostPieces,
        Position(new Vector3(...position)),
        Shards({ shape, height, heading, tilt, appearedAt: world.get(Time)!.elapsed, firesAt: 1e6, isArmor: false }),
        Velocity,
      );
      if (armor) target.add(Armored({ shape: armor }));
      return target;
    },

    destroy,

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
     * armor, only that breaks, and the player bounces off.
     */
    ram: (entity: Entity, velocity: Vector3) => {
      if (entity.has(Armored)) {
        breakArmor(entity, away.copy(velocity).setY(0).multiplyScalar(ARMOR_PUSH));
        bouncePlayer(entity.get(Position)!);
        useRecordStore.setState({ armorBroken: true });
      } else {
        hit(entity, Infinity);
        entity.get(Velocity)!.copy(velocity).multiplyScalar(RAM_THROW);
      }
      if (getUpgradeValue(world, "dashReset") > 0) characterStatus.dashReset = true;
      const push = velocity.toArray();
      impulseField.generate({
        position: entity.get(Position)!.toArray(),
        direction: vec3.scale(push, push, RAM_PUSH),
        duration: 0.25,
      });
    },

    repairTower: (amount: number) => {
      world.queryFirst(IsTower)?.set(Health, ({ value, max }) => ({ value: Math.min(value + amount, max), max }));
    },

    /** Gives the tower a part of its `Health` back after a wave, if it has less than that. */
    restoreTower: () => {
      const tower = world.queryFirst(IsTower)!;
      const { value, max } = tower.get(Health)!;
      if (value < max * WAVE_REPAIR) tower.set(Health, { value: max * WAVE_REPAIR, max });
    },

    damageTower: (amount: number) => {
      if (isTowerLost(world)) return;
      const tower = world.queryFirst(IsTower);
      tower?.set(Health, ({ value, max }) => ({ value: Math.max(value - amount, 0), max }));
      tower?.set(LastHit, { time: world.get(Time)!.elapsed });
    },

    showHologram: () => {
      world.queryFirst(IsTower)?.add(Hologram({ shownAt: world.get(Time)!.elapsed }));
    },

    /** Gives the tower all of its `Health` back and turns its hologram off. */
    resetTower: () => {
      const tower = world.queryFirst(IsTower);
      tower?.remove(Hologram);
      tower?.set(Health, ({ max }) => ({ value: max, max }));
      tower?.set(LastHit, { time: -1e6 });
    },
  };
});
