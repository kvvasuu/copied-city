import { useFrame } from "@react-three/fiber";
import type { Entity } from "koota";
import { deltaAngle, remapClamp } from "math";
import { spring } from "math/time";
import { useRef, useState } from "react";
import type { Mesh } from "three";
import { Boss } from "../../../boss/traits";
import { Armored, Destroyed, LastHit, LostPieces, Shards } from "../../../combat/traits";
import { Position } from "../../../ecs/traits";
import { Landing } from "../../../enemies/traits";
import { useStatusStore } from "../../../stores/statusStore";
import { Time } from "../../../time/traits";
import { TOWER_POSITION } from "../../../tower/config";
import { world } from "../../../world";
import { NEVER } from "../interactive/eventProgress";
import createTankMaterial, { pose } from "./createTankMaterial";
import createTankGeometry, { AT_THE_END, WITH_ARMOR } from "./tankGeometry";

const SCALE = 1.1;

/** From its landing until the core lights up and the turret turns to the tower, in seconds. */
const WAKE_TIME = 1.4;
/** How long the turret takes to turn, and the core to change its light. */
const TURN_TIME = 0.5;
const LIGHT_TIME = 0.15;
/** With the armor open: how far the gun hangs down, in radians, and how bright the core is. */
const OPEN_TILT = 0.14;
const OPEN_LIGHT = 1.7;
/** How long the gun glows before a shot. */
const CHARGE_TIME = 0.8;
const HIT_TIME = 0.25;
/** How long the armor takes to fly away and to come back, and what it loses to fall off. */
const OPEN_TIME = 0.8;
const CLOSE_TIME = 0.6;

/** How hard the landing and a shot push it down, and a shot the gun back. In meters per second. */
const LANDING_PUSH = -5.5;
const SHOT_PUSH = -0.8;
const RECOIL_PUSH = 8;
/** How it comes back from that, see `spring.update`. */
const LIFT_TIME = 0.22;
const LIFT_DAMPING = 0.4;
const RECOIL_TIME = 0.22;

const [towerX, , towerZ] = TOWER_POSITION;

const geometry = createTankGeometry();
const material = createTankMaterial();

/** What isn't in the traits of the boss, as only its model needs it. */
const createState = () => ({
  boss: undefined as Entity | undefined,
  turn: spring.create(),
  tilt: spring.create(),
  recoil: spring.create(),
  lift: spring.create(),
  light: spring.create(),
  isOpen: false,
  openedAt: NEVER,
  firesAt: NEVER,
});

/** Sets `pose` for the boss as it is now. */
function update(state: ReturnType<typeof createState>, boss: Entity) {
  const { delta, elapsed } = world.get(Time)!;
  const position = boss.get(Position)!;
  const { heading, firesAt } = boss.get(Shards)!;
  const { speed } = boss.get(Boss)!;
  const landing = boss.get(Landing);
  const armor = boss.get(Armored);
  const destroyed = boss.get(Destroyed);
  const isOpen = !armor;
  const isAwake = !landing || elapsed > landing.at + WAKE_TIME;

  if (isOpen && !state.isOpen) state.openedAt = elapsed;
  state.isOpen = isOpen;
  if (landing && elapsed >= landing.at && elapsed - delta < landing.at) state.lift.velocity = LANDING_PUSH;
  if (elapsed >= state.firesAt && firesAt > state.firesAt) {
    state.lift.velocity += SHOT_PUSH;
    state.recoil.velocity = RECOIL_PUSH;
  }
  state.firesAt = firesAt;

  // The turret stays where it is while the armor is open
  const toTower = Math.atan2(towerX - position.x, towerZ - position.z) - heading;
  if (isAwake && !isOpen) spring.dampAngle(state.turn, toTower, TURN_TIME, delta);
  spring.damp(state.tilt, isOpen ? OPEN_TILT : 0, TURN_TIME, delta);
  spring.update(state.lift, 0, LIFT_TIME, LIFT_DAMPING, delta);
  spring.damp(state.recoil, 0, RECOIL_TIME, delta);
  const pulse = isOpen ? 0.5 * Math.sin(elapsed * 20) : 0.15 * Math.sin(elapsed * 3);
  const light = isOpen ? OPEN_LIGHT : 1;
  spring.damp(state.light, isAwake && !destroyed ? light + pulse : 0, LIGHT_TIME, delta);

  pose.turn.value = deltaAngle(0, state.turn.value);
  pose.tilt.value = state.tilt.value;
  pose.recoil.value = Math.max(state.recoil.value, 0);
  pose.lift.value = state.lift.value;
  pose.driven.value += (speed.value * delta) / SCALE;
  pose.light.value = state.light.value;
  pose.charge.value = landing || isOpen ? 0 : remapClamp(elapsed, firesAt - CHARGE_TIME, firesAt, 0, 1);
  pose.heat.value = remapClamp(elapsed - boss.get(LastHit)!.time, 0, HIT_TIME, 1, 0) ** 2;

  const gone = pose.gone.array as number[];
  boss.get(LostPieces)!.at.forEach((at, i) => (gone[i] = remapClamp(elapsed - at, 0, OPEN_TIME, 0, 1)));
  gone[WITH_ARMOR] = armor
    ? remapClamp(elapsed - armor.closedAt, 0, CLOSE_TIME, 1, 0)
    : remapClamp(elapsed - state.openedAt, 0, OPEN_TIME, 0, 1);
  gone[AT_THE_END] = destroyed ? remapClamp(elapsed, destroyed.start, destroyed.end, 0, 1) : 0;
}

/** The boss. */
export default function Tank() {
  const mesh = useRef<Mesh>(null);
  const [state] = useState(createState);

  useFrame(() => {
    if (!mesh.current) return;
    const boss = world.queryFirst(Boss);
    // Also drawn behind the loading screen, so that nothing compiles when it shows up
    mesh.current.visible = !!boss || !useStatusStore.getState().sceneRendered;
    if (!boss) return;

    if (boss !== state.boss) Object.assign(state, createState(), { boss });
    update(state, boss);
    mesh.current.position.copy(boss.get(Position)!);
    mesh.current.rotation.y = boss.get(Shards)!.heading;
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      scale={SCALE}
      // Its pieces fly out of its bounds
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}
