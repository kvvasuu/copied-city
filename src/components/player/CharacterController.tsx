import { useKeyboardControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { degreesToRadians, lerp } from "math";
import { easing } from "math/time";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Line3, Object3D, Quaternion, Vector3, type Group } from "three";
import { findContact, findGround } from "../../collision/colliders";
import { IS_TOUCH } from "../../device";
import { Position } from "../../ecs/traits";
import { characterStatus } from "../../player/characterStatus";
import { EXHAUSTED_JUMP_SPEED, EXHAUSTED_SPEED } from "../../player/config";
import { readTouchInput } from "../../player/touchInput";
import { isExhausted } from "../../player/values";
import { playSound } from "../../sound/sounds";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { IsLocked } from "../../targeting/traits";
import { getTarget } from "../../targeting/values";
import { FIELD_Z } from "../../tower/config";
import { Hologram } from "../../tower/traits";
import { getTower } from "../../tower/values";
import { getUpgradeValue } from "../../upgrades/values";
import { world } from "../../world";

const CAPSULE_RADIUS = 0.34;
const CAPSULE_HALF_LENGTH = 0.3;

const WALK_SPEED = 8;
/** Not faster: the player would move by more than its radius in one physics step, and could go through walls. */
const DASH_SPEED = 20;
/** In seconds. */
const DASH_TIME = 0.45;
/**
 * A thumb isn't as exact as a mouse. So with fingers a dash goes right at the target if it's this close, in meters, and
 * about where the player wants to go.
 */
const DASH_HELP = { distance: 9, alignment: Math.cos(degreesToRadians(40)) };
const ACCELERATION = 24;
const COUNTER_ACCELERATION = 36;
const DECELERATION = 16;
const AIR_CONTROL = 0.5;
const TURN_SPEED = 15;

/** How long a blast takes the controls away, in seconds. About as long as the player is in the air after it. */
const STUN_TIME = 0.5;
/** From one blast to the next that can throw the player, in seconds. A group of runners blows up faster than that. */
const BLAST_INTERVAL = 1.5;

/** A jump is quick and 1.8 m high, so that a dash in it gets to the drones. */
const JUMP_SPEED = 8.5;
const JUMP_GRAVITY = { rise: 20, fall: 26 };
/** Lighter after a blast or over an edge, where the player can't do much. */
const GRAVITY = { rise: 5, fall: 10 };
const MAX_FALL_SPEED = 50;
/** Of the middle of the player. Any higher, it could get over the walls of the city. */
const MAX_HEIGHT = 3.8;

/** From the center of the capsule's lower cap to the ground. */
const HOVER_HEIGHT = 0.84;
/** Ground this far below still pulls the player down while it isn't in the air. */
const GROUND_REACH = 1.64;
const GROUND_SENSOR_RADIUS = 0.12;
const HOVER_STIFFNESS = 300;
const HOVER_DAMPING = 50;

const MAX_CONTACTS = 4;

/** From one dash to the next, in seconds. */
export const getDashRecharge = () => DASH_TIME + getUpgradeValue(world, "dash");

const ahead = new Vector3();
const right = new Vector3();
const aim = new Vector3();
const change = new Vector3();
const facing = new Quaternion();
const axis = new Line3();
const normal = new Vector3();

function placeAxis() {
  axis.start.copy(characterStatus.position).y += CAPSULE_HALF_LENGTH;
  axis.end.copy(characterStatus.position).y -= CAPSULE_HALF_LENGTH;
}

export default function CharacterController({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  const sceneRendered = useStatusStore((state) => state.sceneRendered);
  const run = useStatusStore((state) => state.run);
  const [, getKeys] = useKeyboardControls();
  const [motion] = useState(() => ({
    previousPosition: characterStatus.position.clone(),
    previousQuaternion: characterStatus.quaternion.clone(),
    onGround: false,
    jumping: false,
    dashHeld: false,
    dashDirection: new Vector3(),
    dashEndSpeed: 0,
    sinceDash: Infinity,
    sinceBlast: Infinity,
  }));

  // Otherwise the player would be drawn on the way to the start, and could still be dashing or stunned
  useEffect(() => {
    motion.previousPosition.copy(characterStatus.position);
    motion.previousQuaternion.copy(characterStatus.quaternion);
    motion.sinceDash = Infinity;
    motion.sinceBlast = Infinity;
  }, [motion, run]);

  useFrame(
    ({ camera, delta }) => {
      if (!sceneRendered) return;
      const { position, quaternion, linvel, blast, recoil, inputDir } = characterStatus;
      const { forward, backward, leftward, rightward, ...keys } = getKeys();
      const thumbs = readTouchInput();
      const dash = keys.dash || thumbs.dash;
      const jump = keys.jump || thumbs.jump;

      motion.previousPosition.copy(position);
      motion.previousQuaternion.copy(quaternion);

      motion.sinceBlast += delta;
      if (blast.lengthSq() > 0 && motion.sinceBlast > BLAST_INTERVAL) {
        linvel.copy(blast);
        motion.onGround = false;
        motion.jumping = false;
        motion.sinceBlast = 0;
      }
      blast.set(0, 0, 0);
      if (recoil.lengthSq() > 0) {
        linvel.copy(recoil);
        recoil.set(0, 0, 0);
        motion.onGround = false;
        motion.jumping = true;
        // Ends the dash
        motion.sinceDash = Math.max(motion.sinceDash, DASH_TIME);
      }
      const stunned = motion.sinceBlast < STUN_TIME;
      const exhausted = isExhausted(world);

      const locked = world.queryFirst(IsLocked)?.get(Position);
      if (locked) ahead.subVectors(locked, position);
      else camera.getWorldDirection(ahead);
      ahead.setY(0).normalize();
      right.crossVectors(ahead, Object3D.DEFAULT_UP);
      inputDir.set(0, 0, 0);
      if (forward) inputDir.add(ahead);
      if (backward) inputDir.sub(ahead);
      if (rightward) inputDir.add(right);
      if (leftward) inputDir.sub(right);
      inputDir.addScaledVector(ahead, thumbs.stick.y).addScaledVector(right, thumbs.stick.x);
      if (stunned) inputDir.set(0, 0, 0);
      inputDir.clampLength(0, 1);

      const target = getTarget(world)?.get(Position);
      const targetDistance = target ? aim.subVectors(target, position).setY(0).length() : Infinity;
      if (target) aim.normalize();
      else aim.copy(ahead);

      motion.sinceDash += delta;
      const recharged = motion.sinceDash > getDashRecharge();
      const ready = recharged || characterStatus.dashReset;
      characterStatus.dashed = !stunned && !exhausted && dash && !motion.dashHeld && ready;
      // A dash pressed while stunned starts right after that
      if (!stunned) motion.dashHeld = dash;
      if (characterStatus.dashed) {
        const held = inputDir.lengthSq() > 0;
        const isHelped =
          IS_TOUCH &&
          targetDistance < DASH_HELP.distance &&
          inputDir.dot(aim) > DASH_HELP.alignment * inputDir.length();
        // With no direction held, a dash goes where the camera looks or at the target
        const { x, z } = motion.dashDirection.copy(held && !isHelped ? inputDir : aim).normalize();
        linvel.set(x * DASH_SPEED, Math.max(linvel.y, 0), z * DASH_SPEED);
        motion.dashEndSpeed = held ? WALK_SPEED : 0;
        motion.sinceDash = 0;
        characterStatus.dashReset = false;
        characterStatus.freeDash = !recharged;
        playSound("dash");
      }
      const dashing = motion.sinceDash < DASH_TIME;
      characterStatus.dashing = dashing;
      if (dashing) inputDir.copy(motion.dashDirection);

      const moving = inputDir.lengthSq() > 0;
      characterStatus.aiming = !!locked || useCameraStore.getState().zoomed || useStatusStore.getState().firing;
      if (moving || characterStatus.aiming) {
        const { x, z } = characterStatus.aiming ? aim : inputDir;
        facing.setFromAxisAngle(Object3D.DEFAULT_UP, Math.atan2(x, z));
        quaternion.slerp(facing, TURN_SPEED * delta);
      }

      if (dashing) {
        // Only a limit, so a dash that a wall stopped doesn't push into it again
        const limit = lerp(DASH_SPEED, motion.dashEndSpeed, easing.cubicIn(motion.sinceDash / DASH_TIME));
        const { x, z } = change.copy(linvel).setY(0).clampLength(0, limit);
        linvel.set(x, linvel.y, z);
      } else if (moving) {
        const acceleration = linvel.dot(inputDir) > 0 ? ACCELERATION : COUNTER_ACCELERATION;
        const control = motion.onGround ? 1 : AIR_CONTROL;
        change.copy(inputDir).multiplyScalar(exhausted ? EXHAUSTED_SPEED : WALK_SPEED).sub(linvel);
        linvel.add(change.setY(0).clampLength(0, acceleration * control * delta));
      } else if (motion.onGround) {
        change.copy(linvel).setY(0).clampLength(0, DECELERATION * delta);
        linvel.sub(change);
      }

      placeAxis();
      const groundDistance = findGround(axis.end, GROUND_SENSOR_RADIUS, GROUND_REACH);
      const touchesGround = groundDistance < HOVER_HEIGHT && linvel.y <= 0;
      characterStatus.jumped = !stunned && jump && motion.onGround;
      motion.onGround = !characterStatus.jumped && (touchesGround || (motion.onGround && groundDistance < GROUND_REACH));

      if (characterStatus.jumped) {
        playSound("jump");
        linvel.y = exhausted ? EXHAUSTED_JUMP_SPEED : JUMP_SPEED;
        motion.jumping = true;
      } else if (motion.onGround) {
        motion.jumping = false;
        const lift = HOVER_STIFFNESS * (HOVER_HEIGHT - groundDistance) - HOVER_DAMPING * linvel.y;
        linvel.y += lift * delta;
      } else {
        const { rise, fall } = motion.jumping ? JUMP_GRAVITY : GRAVITY;
        linvel.y = Math.max(linvel.y - (linvel.y > 0 ? rise : fall) * delta, -MAX_FALL_SPEED);
        // A dash in the air goes straight ahead and doesn't fall
        if (dashing) linvel.y = Math.max(linvel.y, 0);
        if (position.y > MAX_HEIGHT) linvel.y = Math.min(linvel.y, 0);
      }

      position.addScaledVector(linvel, delta);

      for (let i = 0; i < MAX_CONTACTS; i++) {
        placeAxis();
        const depth = findContact(axis, CAPSULE_RADIUS, normal);
        if (depth <= 0) break;
        position.addScaledVector(normal, depth);
        linvel.addScaledVector(normal, Math.max(-linvel.dot(normal), 0));
      }

      // No way back from the tower once it's defended
      if (position.z > FIELD_Z - CAPSULE_RADIUS && getTower(world).has(Hologram)) {
        position.z = FIELD_Z - CAPSULE_RADIUS;
        linvel.z = Math.min(linvel.z, 0);
      }
    },
    { phase: "physics", id: "character" },
  );

  useFrame(
    ({ overstep }) => {
      if (!group.current) return;
      const { position, quaternion, renderPosition } = characterStatus;
      renderPosition.lerpVectors(motion.previousPosition, position, overstep);
      group.current.position.copy(renderPosition);
      group.current.quaternion.slerpQuaternions(motion.previousQuaternion, quaternion, overstep);
    },
    // Before everything that reads `renderPosition`
    { before: "update" },
  );

  return <group ref={group}>{children}</group>;
}
