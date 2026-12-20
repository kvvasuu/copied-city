import { useFrame } from "@react-three/fiber";
import { spring } from "math/time";
import { useEffect, useRef, useState } from "react";
import type { Group } from "three";
import { playSound } from "../../sound/sounds";
import { uiClock, wakeUi } from "../../uiClock";
import Box from "../world-ui/Box";
import Fade from "../world-ui/Fade";
import Label from "../world-ui/Label";
import { BACK_LAYER, BROWN, CREAM, DARK_PLATE, FRONT_LAYER } from "../world-ui/theme";
import Button from "./Button";
import { setCursor } from "./cursor";
import Marker from "./Marker";
import useMenuKeys from "./useMenuKeys";

const WIDTH = 780;
const HEIGHT = 355;
const LEFT = -WIDTH / 2;
const TOP = HEIGHT / 2;
const HEADER_HEIGHT = 48;

const BUTTON_WIDTH = 180;
/** From the left and the top of the window. */
const YES_LEFT = 132;
const NO_LEFT = 468;
const BUTTONS_Y = 300;
/** From the left edge of a button to the marker. */
const MARKER_GAP = 41;
const MARKER_TIME = 0.06;

const YES = 0;
const NO = 1;

interface ConfirmScreenProps {
  visible: boolean;
  message: string;
  onYes: () => void;
  onNo: () => void;
}

/** A window that asks before something that can't be undone. */
export default function ConfirmScreen({ visible, message, onYes, onNo }: ConfirmScreenProps) {
  const marker = useRef<Group>(null);
  const [chosen, setChosen] = useState(NO);
  const [markerX] = useState(() => spring.create(NO_LEFT));

  const buttons = [
    { text: "Yes", left: YES_LEFT, onClick: onYes },
    { text: "No", left: NO_LEFT, onClick: onNo },
  ];

  const choose = (index: number) => {
    if (index !== chosen) playSound("hover");
    setChosen(index);
  };
  const press = (onClick: () => void) => {
    playSound("click");
    onClick();
  };

  useEffect(wakeUi, [chosen]);

  useEffect(() => {
    if (visible) setChosen(NO);
  }, [visible]);

  useMenuKeys(visible, ({ code, repeat }) => {
    if (code === "KeyA" || code === "ArrowLeft") choose(YES);
    else if (code === "KeyD" || code === "ArrowRight") choose(NO);
    else if (code === "Enter" && !repeat) press(buttons[chosen].onClick);
  });

  useFrame(() => {
    spring.damp(markerX, buttons[chosen].left, MARKER_TIME, uiClock.delta);
    marker.current?.position.setX(markerX.value - MARKER_GAP);
  });

  return (
    <Fade visible={visible}>
      <group position={[LEFT, TOP, 0]}>
        <Box
          width={WIDTH}
          height={HEADER_HEIGHT}
          color={DARK_PLATE}
          position={[WIDTH / 2, -HEADER_HEIGHT / 2, 0]}
          renderOrder={BACK_LAYER - 1}
        />
        <Box width={24} height={24} color={CREAM} position={[30, -HEADER_HEIGHT / 2, 0]} renderOrder={FRONT_LAYER} />
        <Label size={25} letterSpacing={9} color={CREAM} anchor="left" position={[58, -HEADER_HEIGHT / 2, 0]}>
          SYSTEM MESSAGE
        </Label>

        <Box
          width={WIDTH}
          height={HEIGHT - HEADER_HEIGHT}
          color={CREAM}
          position={[WIDTH / 2, -(HEIGHT + HEADER_HEIGHT) / 2, 0]}
          renderOrder={BACK_LAYER - 1}
        />
        <Label size={26} letterSpacing={1.5} color={BROWN} anchor="left" position={[28, -80, 0]}>
          {message}
        </Label>
        <Box width={WIDTH - 24} height={2} color={BROWN} opacity={0.3} position={[WIDTH / 2, -241, 0]} />

        <group ref={marker} position-y={-BUTTONS_Y}>
          <Marker />
        </group>
        {buttons.map(({ text, left, onClick }, index) => (
          <group key={text} position={[left, -BUTTONS_Y, 0]}>
            <Button
              text={text}
              chosen={index === chosen}
              width={BUTTON_WIDTH}
              outlined={false}
              onPaper
              {...(visible && {
                onClick: () => press(onClick),
                onPointerOver: () => {
                  choose(index);
                  setCursor("pointer");
                },
                onPointerOut: () => setCursor(""),
              })}
            />
          </group>
        ))}
      </group>
    </Fade>
  );
}
