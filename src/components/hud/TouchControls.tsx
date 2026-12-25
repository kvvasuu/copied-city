import { useFrame } from "@react-three/fiber";
import { spring } from "math/time";
import { useRef, useState } from "react";
import type { Group } from "three";
import { abs, length, max, positionGeometry, uniform, vec2 } from "three/tsl";
import type { Node } from "three/webgpu";
import { touchInput } from "../../player/touchInput";
import { useStatusStore } from "../../stores/statusStore";
import { uiClock } from "../../uiClock";
import Fade from "../world-ui/Fade";
import Shape from "../world-ui/Shape";
import { boxDistance } from "../world-ui/shapes";
import { BACK_LAYER, BROWN, CREAM } from "../world-ui/theme";
import { sharp, useHalfSize } from "./units";
import { lines, upgradeIcons } from "./upgradeIcons";
import useThumbs, { STICK_RADIUS, type Buttons } from "./useThumbs";

const KNOB_RADIUS = 34;
/** Of the thin line around a button and around the knob, from its edge. */
const RIM = 6;
const PRESS_TIME = 0.04;

const fromMiddle = length(positionGeometry.xy);
const disc = (radius: number) => sharp(fromMiddle.sub(radius));
const rim = (radius: number) => sharp(abs(fromMiddle.sub(radius)).sub(1)).mul(0.6);

const stickNode = max(rim(STICK_RADIUS), disc(STICK_RADIUS).mul(0.12));
const knobNode = max(rim(KNOB_RADIUS + RIM), disc(KNOB_RADIUS).mul(0.5));
/** The icon of the knob, which shows it in front of dark walls too. */
const ringNode = sharp(abs(fromMiddle.sub(12)).sub(2));

/** One of the arrowheads of a dash, which goes to the right. */
const arrow = sharp(lines([9, 0], [-8, 17], 4));
const bars = sharp(boxDistance(vec2(positionGeometry.x.abs().sub(6.5), positionGeometry.y), vec2(3, 11)));

/** Where everything is, from the middle of the screen. */
function useLayout() {
  const { halfWidth, halfHeight, isPortrait } = useHalfSize();
  // A phone on its side has its camera there
  const side = halfWidth - (isPortrait ? 0 : 45);
  const buttons: Buttons = {
    dash: { x: side - 98, y: 150 - halfHeight, radius: 56 },
    jump: { x: side - 218, y: 92 - halfHeight, radius: 44 },
    pause: { x: side - 56, y: halfHeight - 62, radius: 27 },
  };
  return { buttons, stick: { x: 130 - side, y: 140 - halfHeight } };
}

interface TouchButtonProps {
  button: Buttons[keyof Buttons];
  iconNode: Node<"float">;
  /** Turns the icon, in radians. */
  turn?: number;
  isPressed?: () => boolean;
}

/** A round plate with an icon. It gets smaller and darker under a thumb. */
function TouchButton({ button: { x, y, radius }, iconNode, turn = 0, isPressed }: TouchButtonProps) {
  const group = useRef<Group>(null);
  const [pressed] = useState(() => spring.create());
  const [plate] = useState(() => {
    const strength = uniform(0.5);
    return { strength, opacityNode: max(rim(radius + RIM), disc(radius).mul(strength)) };
  });
  const size = 2 * (radius + RIM + 2);

  useFrame(() => {
    spring.damp(pressed, isPressed?.() ? 1 : 0, PRESS_TIME, uiClock.delta);
    plate.strength.value = 0.5 + 0.35 * pressed.value;
    group.current?.scale.setScalar(1 - 0.08 * pressed.value);
  });

  return (
    <group ref={group} position={[x, y, 0]}>
      <Shape width={size} height={size} color={BROWN} opacityNode={plate.opacityNode} renderOrder={BACK_LAYER} />
      <group rotation-z={turn}>
        <Shape width={size} height={size} color={CREAM} opacityNode={iconNode} />
      </group>
    </group>
  );
}

/**
 * What a phone has in place of the keys: a stick under one thumb, and a button to dash and one to jump under the other,
 * which looks around too. The pod shoots on its own, and a tap does the rest.
 */
export default function TouchControls() {
  const playing = useStatusStore((state) => state.gameStarted && !state.paused && !state.page);
  const controlsEnabled = useStatusStore((state) => state.controlsEnabled);
  const { buttons, stick: home } = useLayout();
  const stick = useThumbs(playing, buttons);
  const ring = useRef<Group>(null);
  const knob = useRef<Group>(null);

  useFrame(() => {
    const { x, y } = stick.finger === null ? home : stick.middle;
    ring.current?.position.set(x, y, 0);
    knob.current?.position.set(stick.thumb.x, stick.thumb.y, 0);
  });

  const ringSize = 2 * (STICK_RADIUS + 2);
  const knobSize = 2 * (KNOB_RADIUS + RIM + 2);

  return (
    <>
      <Fade visible={playing && controlsEnabled}>
        <group ref={ring}>
          <Shape width={ringSize} height={ringSize} color={BROWN} opacityNode={stickNode} renderOrder={BACK_LAYER} />
          <group ref={knob}>
            <Shape width={knobSize} height={knobSize} color={BROWN} opacityNode={knobNode} renderOrder={BACK_LAYER} />
            <Shape width={knobSize} height={knobSize} color={CREAM} opacityNode={ringNode} />
          </group>
        </group>
        <TouchButton button={buttons.dash} iconNode={upgradeIcons.dashReset} isPressed={() => touchInput.dash} />
        <TouchButton button={buttons.jump} iconNode={arrow} turn={Math.PI / 2} isPressed={() => touchInput.jump} />
      </Fade>

      <Fade visible={playing}>
        <TouchButton button={buttons.pause} iconNode={bars} />
      </Fade>
    </>
  );
}
