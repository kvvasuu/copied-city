import { useEffect, useEffectEvent, useState } from "react";
import { Vector2, type Vector2Like } from "three";
import { interactionActions } from "../../interaction/actions";
import { IsFocused } from "../../interaction/traits";
import { touchInput } from "../../player/touchInput";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { targetingActions } from "../../targeting/actions";
import { world } from "../../world";
import { getUnit, useHalfSize } from "./units";

export type ButtonName = "dash" | "jump" | "pause";
/** From the middle of the screen, in units of the HUD, like everything here. */
export type Buttons = Record<ButtonName, Vector2Like & { radius: number }>;

/** From the middle of the stick to its rim, and how far a thumb can move on it before the player does. */
export const STICK_RADIUS = 78;
const DEAD_ZONE = 10;
/** How far from its middle a button feels a finger, as a multiple of its radius. */
const BUTTON_REACH = 1.25;
/** A touch this short, in milliseconds, that doesn't move farther than this is a tap. */
const TAP = { time: 220, distance: 14 };
/** One that moves this far while the camera is locked on a target wants to look somewhere else. */
const LOOK_AWAY = 60;

/** Uses what is next to the player, or else locks on a target or lets go of it. */
function tap(isStick: boolean) {
  const { sight } = useCameraStore.getState();
  if (sight === "fallenPod" || world.queryFirst(IsFocused)) interactionActions(world).interact();
  else if (!isStick) targetingActions(world).toggle();
}

/**
 * Follows the fingers while it is `enabled`. One on the left half moves the player with a stick around the place where it
 * landed. The ones that don't press a button either are left for the camera. Returns where the stick is.
 */
export default function useThumbs(enabled: boolean, buttons: Buttons) {
  const { halfWidth, halfHeight } = useHalfSize();
  const [stick] = useState(() => ({ finger: null as number | null, middle: new Vector2(), thumb: new Vector2() }));
  /** The fingers on the buttons, and where and when the others landed. */
  const [presses] = useState(() => new Map<number, ButtonName>());
  const [landings] = useState(() => new Map<number, { point: Vector2; time: number }>());

  const find = ({ clientX, clientY }: PointerEvent) => {
    const unit = getUnit({ width: innerWidth, height: innerHeight });
    return new Vector2(clientX / unit - halfWidth, halfHeight - clientY / unit);
  };

  const push = (point: Vector2) => {
    const { middle, thumb } = stick;
    thumb.subVectors(point, middle);
    if (thumb.length() > STICK_RADIUS) {
      // The stick comes along, so that the way back isn't any longer
      thumb.setLength(STICK_RADIUS);
      middle.subVectors(point, thumb);
    }
    const pushed = Math.max(thumb.length() - DEAD_ZONE, 0) / (STICK_RADIUS - DEAD_ZONE);
    touchInput.stick.copy(thumb).setLength(pushed);
  };

  const lift = (finger: number) => {
    presses.delete(finger);
    const pressed = [...presses.values()];
    touchInput.dash = pressed.includes("dash");
    touchInput.jump = pressed.includes("jump");
    if (finger !== stick.finger) return;
    stick.finger = null;
    stick.thumb.set(0, 0);
    touchInput.stick.set(0, 0);
  };

  const onDown = useEffectEvent((e: PointerEvent) => {
    const point = find(e);
    const names = Object.keys(buttons) as ButtonName[];
    const name = names.find((name) => point.distanceTo(buttons[name]) < buttons[name].radius * BUTTON_REACH);

    if (name === "pause") useStatusStore.setState({ paused: true });
    else if (name) {
      presses.set(e.pointerId, name);
      touchInput[name] = true;
    } else {
      landings.set(e.pointerId, { point, time: e.timeStamp });
      if (point.x > 0 || stick.finger !== null) return;
      stick.finger = e.pointerId;
      stick.middle.copy(point);
    }
    // Not for the camera
    e.stopPropagation();
  });

  const onMove = useEffectEvent((e: PointerEvent) => {
    if (e.pointerId === stick.finger) {
      push(find(e));
      return;
    }
    const landing = landings.get(e.pointerId);
    if (landing && landing.point.distanceTo(find(e)) > LOOK_AWAY) targetingActions(world).release();
  });

  const onUp = useEffectEvent((e: PointerEvent) => {
    const landing = landings.get(e.pointerId);
    const isStick = e.pointerId === stick.finger;
    landings.delete(e.pointerId);
    lift(e.pointerId);
    if (!landing || e.type === "pointercancel") return;
    const isShort = e.timeStamp - landing.time < TAP.time;
    if (isShort && landing.point.distanceTo(find(e)) < TAP.distance) tap(isStick);
  });

  const liftAll = useEffectEvent(() => {
    landings.clear();
    for (const finger of presses.keys()) lift(finger);
    if (stick.finger !== null) lift(stick.finger);
  });

  useEffect(() => {
    if (!enabled) return;
    // Before the canvas gets them
    const options = { capture: true };
    window.addEventListener("pointerdown", onDown, options);
    window.addEventListener("pointermove", onMove, options);
    window.addEventListener("pointerup", onUp, options);
    window.addEventListener("pointercancel", onUp, options);
    return () => {
      window.removeEventListener("pointerdown", onDown, options);
      window.removeEventListener("pointermove", onMove, options);
      window.removeEventListener("pointerup", onUp, options);
      window.removeEventListener("pointercancel", onUp, options);
      liftAll();
    };
  }, [enabled]);

  return stick;
}
