import { useFrame } from "@react-three/fiber";
import { clamp, degreesToRadians, lerp, quat, remap, remapClamp, smoothstep, vec3, type Vec3 } from "math";
import { easing, spring, spring3 } from "math/time";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  AdditiveAnimationBlendMode,
  AnimationClip,
  Bone,
  QuaternionKeyframeTrack,
  type AnimationAction,
  type AnimationMixer,
  type Object3D,
} from "three";
import { gameTime } from "../../gameClock";
import { characterStatus } from "../../player/characterStatus";
import { isExhausted } from "../../player/values";
import { useStatusStore } from "../../stores/statusStore";
import { world } from "../../world";
import useImpact from "./useImpact";

/** Forward tilt at full speed, in radians. */
const MAX_TILT = 0.32;
const MAX_SPEED = 16;
/** The tilt doesn't drop below the one at this speed while the player holds a direction. */
const WALK_SPEED = 8;
/** Lean back while braking and into turns, in radians per m/s of speed changed lately. */
const BRAKE_LEAN = 0.05;
const TURN_LEAN = 0.06;
/** Lean when bouncing off a wall, in radians, and how far the body swings for it, in meters. */
const MAX_BUMP_LEAN = 0.4;
const BUMP_SWING = 0.4;
/** Speed that the hardest hit gives the body, in m/s. */
const MAX_BUMP_SPEED = 7;
/** Forward tilt while falling, in radians. */
const FALL_TILT = 0.15;
/** How far the body dips on landing, in meters. */
const MAX_DIP = 0.18;
/** Without energy the head hangs and the body sinks, in radians and meters. */
const SLUMP_TILT = 0.5;
const SLUMP_DIP = 0.28;
/** How far the arms hang then, as if it jumped, and how fast its own animation is. */
const SLUMP_LIFT = -1.4;
const SLUMP_PACE = 0.3;
/** Falling speed that lifts the arms all the way. */
const LIFT_SPEED = 6;

interface ArmTurn {
  axis: Vec3;
  /** In degrees, at both ends of the turn. The usual pose is in the middle. */
  upper?: [number, number];
  lower: [number, number];
}

const ARM_TURNS = {
  /** From down in a jump to up in a fall. */
  lift: { axis: [1, 0, 0], upper: [-35, 45], lower: [60, -45] },
  /** From forward to back. */
  sweep: { axis: [1, 0, 0], lower: [-90, 90] },
  /** From left to right. */
  sway: { axis: [0, 0, 1], lower: [-40, 40] },
} satisfies Record<string, ArmTurn>;

const REST: Vec3 = [0, 0, 0];
const FORWARD: Vec3 = [0, 0, 1];

/** From `-max` to `max` as `value` goes from `-range` to `range`, slowing down towards both ends. */
const soften = (value: number, range: number, max: number) =>
  remap(smoothstep(-range, range, value), 0, 1, -max, max);

/** One end of the turn at 0 s, the usual pose at 1 s, the other end at 2 s. Plays on top of other clips. */
function createArmClip(armature: Object3D, { axis, upper, lower }: ArmTurn) {
  const tracks: QuaternionKeyframeTrack[] = [];
  armature.traverse((bone) => {
    if (!(bone instanceof Bone)) return;
    // Meshes share names with their bones, and GLTFLoader adds a number to one of them
    const match = bone.name.match(/^Arm-([LR])(-lower)?(_\d+)?$/);
    const turn = match?.[2] ? lower : upper;
    if (!match || !turn) return;

    const mirror = match[1] === "L" ? 1 : -1;
    const values = [turn[0], 0, turn[1]].flatMap((angle) =>
      quat.setAxisAngle(quat.create(), axis, degreesToRadians(angle) * mirror),
    );
    tracks.push(new QuaternionKeyframeTrack(`${bone.name}.quaternion`, [0, 1, 2], values));
  });
  return new AnimationClip("arms", 2, tracks, AdditiveAnimationBlendMode);
}

const createArmClips = (armature: Object3D) => ({
  lift: createArmClip(armature, ARM_TURNS.lift),
  sweep: createArmClip(armature, ARM_TURNS.sweep),
  sway: createArmClip(armature, ARM_TURNS.sway),
});

/** The range leaves room for the springs of the arms to overshoot. */
const turnArms = (action: AnimationAction, amount: number) => {
  action.time = 1 + soften(amount, 1.8, 1);
};

const createMotion = () => ({
  dip: spring.create(),
  lift: spring.create(),
  sweep: spring.create(),
  sway: spring.create(),
  bump: spring3.create(),
  pitch: spring.create(),
  roll: spring.create(),
  slump: spring.create(),
  /** The velocity a moment ago. */
  trail: spring3.create(),
  lastVertical: 0,
});

const velocity = vec3.create();
const facing = quat.create();
const change = vec3.create();
const swing = vec3.create();
const heading = vec3.create();
const flow = vec3.create();

/**
 * Gives the pod weight. It tilts where it goes, leans back to brake and into turns, bounces off walls, dips on landing, and
 * its arms trail behind when it jumps, falls and dashes. Without energy it slumps and sways.
 */
export default function usePodMotion(
  group: RefObject<Object3D | null>,
  armature: Object3D,
  mixer: AnimationMixer,
) {
  const run = useStatusStore((state) => state.run);
  const [motion] = useState(createMotion);
  const arms = useRef<Record<keyof typeof ARM_TURNS, AnimationAction>>(null);
  const armClips = useMemo(() => createArmClips(armature), [armature]);

  // Otherwise the pod would finish its last move at the start
  useEffect(() => {
    Object.assign(motion, createMotion());
  }, [motion, run]);

  useEffect(() => {
    const root = group.current;
    if (!root) return;
    const play = (clip: AnimationClip) => {
      const action = mixer.clipAction(clip, root);
      // Doesn't play on its own: `useFrame` sets its time
      action.paused = true;
      action.time = 1;
      return action.play();
    };
    const { lift, sweep, sway } = armClips;
    const actions = { lift: play(lift), sweep: play(sweep), sway: play(sway) };
    arms.current = actions;
    return () => {
      arms.current = null;
      for (const action of Object.values(actions)) action.stop();
    };
  }, [group, armClips, mixer]);

  useImpact((lost) => {
    motion.bump.velocity[0] += clamp(lost[0], -MAX_BUMP_SPEED, MAX_BUMP_SPEED);
    motion.bump.velocity[2] += clamp(lost[2], -MAX_BUMP_SPEED, MAX_BUMP_SPEED);
  });

  useFrame(({ delta }) => {
    if (!group.current) return;
    const { linvel, inputDir } = characterStatus;
    const { dip, lift, sweep, sway, bump, pitch, roll, slump, trail } = motion;
    linvel.toArray(velocity);
    quat.invert(facing, characterStatus.quaternion.toArray(facing));

    // Both as seen by the pod: `z` forward, `x` to its left
    spring3.damp(trail, velocity, 0.125, delta);
    vec3.transformQuat(change, vec3.subtract(change, velocity, trail.value), facing);
    spring3.update(bump, REST, 0.17, 0.45, delta);
    vec3.transformQuat(swing, bump.value, facing);
    // While aiming, the pod also moves sideways and backwards
    if (characterStatus.aiming) vec3.transformQuat(heading, inputDir.toArray(heading), facing);
    else vec3.copy(heading, FORWARD);

    vec3.set(flow, linvel.x, 0, linvel.z);
    const speed = vec3.length(flow);
    const moving = inputDir.lengthSq() > 0;
    const falling = soften(-linvel.y, LIFT_SPEED, 1);

    const tilt = moving ? easing.sineOut(clamp(speed, WALK_SPEED, MAX_SPEED) / MAX_SPEED) * MAX_TILT : 0;
    const brake = moving ? 0 : Math.min(change[2], 0) * BRAKE_LEAN;
    const bank = -change[0] * TURN_LEAN * clamp(speed / WALK_SPEED, 0, 1);
    // These don't overshoot: a tilt that does looks like a pendulum
    spring.damp(pitch, tilt * heading[2] + brake + falling * FALL_TILT, 0.17, delta);
    spring.damp(roll, bank - tilt * heading[0], 0.2, delta);
    // With an overshoot, so it wakes up with a jerk
    const weak = spring.update(slump, isExhausted(world) ? 1 : 0, 0.3, 0.55, delta).value;
    const time = gameTime.value;
    const droop = weak * (SLUMP_TILT + 0.07 * Math.sin(time * 2.3));
    group.current.rotation.x = pitch.value - soften(swing[2], BUMP_SWING, MAX_BUMP_LEAN) + droop;
    group.current.rotation.z =
      roll.value + soften(swing[0], BUMP_SWING, MAX_BUMP_LEAN) + weak * 0.12 * Math.sin(time * 1.4);
    mixer.timeScale = lerp(1, SLUMP_PACE, clamp(weak, 0, 1));

    // Jumping and landing push the body the other way
    dip.velocity -= linvel.y - motion.lastVertical;
    motion.lastVertical = linvel.y;
    spring.update(dip, 0, 0.14, 0.4, delta);
    group.current.position.y = soften(dip.value, 0.3, MAX_DIP) - weak * (SLUMP_DIP + 0.05 * Math.sin(time * 1.9));

    // Only a dash is fast enough for the air to push the arms back. They swing past their usual pose when it stops.
    const drag = remapClamp(speed, WALK_SPEED, MAX_SPEED, 0, 1);
    vec3.transformQuat(flow, vec3.normalize(flow, flow), facing);
    spring.update(lift, lerp(falling, SLUMP_LIFT, weak), 0.18, 0.45, delta);
    spring.update(sweep, flow[2] * drag, 0.12, 0.4, delta);
    spring.update(sway, flow[0] * drag, 0.12, 0.4, delta);
    if (!arms.current) return;
    turnArms(arms.current.lift, lift.value);
    turnArms(arms.current.sweep, sweep.value);
    turnArms(arms.current.sway, sway.value);
  });
}
