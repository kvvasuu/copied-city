import { useFrame } from "@react-three/fiber";
import { clamp } from "math";
import { spring } from "math/time";
import { useEffect, useRef, useState } from "react";
import type { Group } from "three";
import { IS_TOUCH } from "../../device";
import { playSound } from "../../sound/sounds";
import { uiClock, wakeUi } from "../../uiClock";
import Box from "../world-ui/Box";
import { useFade } from "../world-ui/fadeContext";
import Label from "../world-ui/Label";
import { BROWN, CREAM, LIGHT } from "../world-ui/theme";
import Button, { BUTTON_HEIGHT, BUTTON_TEXT } from "./Button";
import { setCursor } from "./cursor";
import Marker from "./Marker";
import Slider, { MAX_LEVEL, SLIDER_WIDTH, type SliderProps } from "./Slider";
import useMenuKeys from "./useMenuKeys";

const STEP = IS_TOUCH ? 63 : 76;
const BUTTONS_LEFT = 67;
const MARKER_TIME = 0.06;

/** On a phone they fit in its width. */
const WIDTH = IS_TOUCH ? 390 : 503;
/** For the buttons with a value or a slider on the right. */
const WIDE_WIDTH = IS_TOUCH ? 420 : 745;
const WIDE_EXTENSION = IS_TOUCH ? 8 : 58;
/** From the right edge of a button. */
const VALUE_MARGIN = 19;
const SLIDER_MARGIN = IS_TOUCH ? 10 : 54;

export const getListHeight = (length: number) => (length - 1) * STEP + BUTTON_HEIGHT;

export interface ListedButton {
  text: string;
  /** What it does, for the strip at the bottom of a page. */
  hint?: string;
  onClick?: () => void;
  value?: string;
  slider?: SliderProps;
}

interface ButtonListProps {
  buttons: ListedButton[];
  enabled: boolean;
  chosen: number;
  onChoose: (index: number) => void;
  wide?: boolean;
  onPaper?: boolean;
}

/**
 * Buttons for the mouse, and for the arrows or `WASD` with `Enter`. Left and right move the slider of the chosen one. Goes
 * down from its top left corner.
 */
export default function ButtonList({ buttons, enabled, chosen, onChoose, wide = false, onPaper = false }: ButtonListProps) {
  const marker = useRef<Group>(null);
  const { opacity } = useFade();
  const [markerY] = useState(() => spring.create());

  const width = wide ? WIDE_WIDTH : WIDTH;
  const height = getListHeight(buttons.length);
  const getY = (index: number) => -BUTTON_HEIGHT / 2 - index * STEP;
  const bar = onPaper ? { color: BROWN, opacity: 0.25 } : { color: LIGHT };

  useEffect(wakeUi, [chosen]);

  const choose = (index: number) => {
    if (index !== chosen) playSound("hover");
    onChoose(index);
  };
  const press = (onClick: () => void) => {
    playSound("click");
    onClick();
  };
  const slideTo = (next: number, { level, onChange }: SliderProps) => {
    if (next === level) return;
    playSound("hover");
    onChange(next);
  };

  useMenuKeys(enabled, (e) => {
    const { length } = buttons;
    const { onClick, slider } = buttons[chosen];
    const slide = (step: number) => slider && slideTo(clamp(slider.level + step, 0, MAX_LEVEL), slider);
    if (e.code === "KeyS" || e.code === "ArrowDown") choose((chosen + 1) % length);
    else if (e.code === "KeyW" || e.code === "ArrowUp") choose((chosen + length - 1) % length);
    else if (e.code === "KeyD" || e.code === "ArrowRight") slide(1);
    else if (e.code === "KeyA" || e.code === "ArrowLeft") slide(-1);
    else if (e.code === "Enter" && !e.repeat && onClick) press(onClick);
  });

  useFrame(() => {
    if (opacity.value === 0) markerY.value = getY(chosen);
    else spring.damp(markerY, getY(chosen), MARKER_TIME, uiClock.delta);
    marker.current?.position.setY(markerY.value);
  });

  return (
    <>
      <Box width={14} height={height} {...bar} position={[7, -height / 2, 0]} />
      <Box width={3.5} height={height} {...bar} position={[23.5, -height / 2, 0]} />

      <group ref={marker} position-x={25}>
        <Marker />
      </group>

      {buttons.map(({ text, onClick, value, slider }, index) => (
        <group key={text} position={[BUTTONS_LEFT, getY(index), 0]}>
          <Button
            text={text}
            chosen={index === chosen}
            width={width}
            extension={wide ? WIDE_EXTENSION : 0}
            outlined={!wide}
            onPaper={onPaper}
            {...(enabled && {
              onClick: onClick && (() => press(onClick)),
              onPointerOver: () => {
                choose(index);
                setCursor("pointer");
              },
              onPointerOut: () => setCursor(""),
            })}
          />
          {value && (
            <Label
              {...BUTTON_TEXT}
              color={index === chosen ? CREAM : BROWN}
              anchor="right"
              position={[width - VALUE_MARGIN, 0, 0]}
            >
              {value}
            </Label>
          )}
          {slider && (
            <group position={[width - SLIDER_MARGIN - SLIDER_WIDTH / 2, 0, 0]}>
              <Slider {...slider} chosen={index === chosen} onChange={(level) => slideTo(level, slider)} />
            </group>
          )}
        </group>
      ))}
    </>
  );
}
