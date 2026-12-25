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
import { useHalfSize } from "./units";
import useMenuKeys from "./useMenuKeys";

/** With the buttons from the left of the window. */
const WIDE = { width: 780, buttonWidth: 180, yesLeft: 132, noLeft: 468 };
/** On an upright phone, where the message takes two lines. */
const NARROW = { width: 500, buttonWidth: 156, yesLeft: 54, noLeft: 290 };
const HEIGHT = 355;
const TOP = HEIGHT / 2;
const HEADER_HEIGHT = 48;

/** From the top of the window. */
const MESSAGE_Y = 80;
const BUTTONS_Y = 300;
const LINE_HEIGHT = 40;
/** From the left edge of a button to the marker. */
const MARKER_GAP = 41;
const MARKER_TIME = 0.06;

const YES = 0;
const NO = 1;

interface ConfirmScreenProps {
  visible: boolean;
  /** In sentences. */
  message: string[];
  onYes: () => void;
  onNo: () => void;
}

/** A window that asks before something that can't be undone. */
export default function ConfirmScreen({ visible, message, onYes, onNo }: ConfirmScreenProps) {
  const marker = useRef<Group>(null);
  const [chosen, setChosen] = useState(NO);
  const isNarrow = 2 * useHalfSize().halfWidth < WIDE.width;
  const { width, buttonWidth, yesLeft, noLeft } = isNarrow ? NARROW : WIDE;
  const lines = isNarrow ? message : [message.join(" ")];
  const [markerX] = useState(() => spring.create(noLeft));

  const buttons = [
    { text: "Yes", left: yesLeft, onClick: onYes },
    { text: "No", left: noLeft, onClick: onNo },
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
      {/* A new one for each width, as materials keep the nodes they started with */}
      <group key={width} position={[-width / 2, TOP, 0]}>
        <Box
          width={width}
          height={HEADER_HEIGHT}
          color={DARK_PLATE}
          position={[width / 2, -HEADER_HEIGHT / 2, 0]}
          renderOrder={BACK_LAYER - 1}
        />
        <Box width={24} height={24} color={CREAM} position={[30, -HEADER_HEIGHT / 2, 0]} renderOrder={FRONT_LAYER} />
        <Label size={25} letterSpacing={9} color={CREAM} anchor="left" position={[58, -HEADER_HEIGHT / 2, 0]}>
          SYSTEM MESSAGE
        </Label>

        <Box
          width={width}
          height={HEIGHT - HEADER_HEIGHT}
          color={CREAM}
          position={[width / 2, -(HEIGHT + HEADER_HEIGHT) / 2, 0]}
          renderOrder={BACK_LAYER - 1}
        />
        {lines.map((line, index) => (
          <Label
            key={line}
            size={26}
            letterSpacing={1.5}
            color={BROWN}
            anchor="left"
            position={[28, -MESSAGE_Y - index * LINE_HEIGHT, 0]}
          >
            {line}
          </Label>
        ))}
        <Box width={width - 24} height={2} color={BROWN} opacity={0.3} position={[width / 2, -241, 0]} />

        <group ref={marker} position-y={-BUTTONS_Y}>
          <Marker />
        </group>
        {buttons.map(({ text, left, onClick }, index) => (
          <group key={text} position={[left, -BUTTONS_Y, 0]}>
            <Button
              text={text}
              chosen={index === chosen}
              width={buttonWidth}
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
