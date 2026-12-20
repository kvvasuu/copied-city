import { useMemo } from "react";
import { color, max, mix, positionGeometry, step, vec2 } from "three/tsl";
import type { Node } from "three/webgpu";
import { useFade } from "../world-ui/fadeContext";
import Label from "../world-ui/Label";
import Shape from "../world-ui/Shape";
import { boxDistance } from "../world-ui/shapes";
import { BACK_LAYER, BROWN, CREAM, DARK_PLATE, PAPER } from "../world-ui/theme";
import { sharp } from "./units";
import useFill from "./useFill";

export const CARD_WIDTH = 504;
export const CARD_HEIGHT = 100;
/** Of the shadow of a chosen card. */
const MARGIN = 5;
export const ICON_WIDTH = 84;
export const ICON_HEIGHT = 72;
/** From the middle of the card. */
const ICON_X = -132;
const TEXT_X = -66;
const LINES_X = 228;

const point = positionGeometry.xy;
const halfSize = vec2(CARD_WIDTH / 2, CARD_HEIGHT / 2);
const plate = sharp(boxDistance(point, halfSize));
const shadow = sharp(boxDistance(point.sub(vec2(2, -3)), halfSize)).mul(0.5);
const icon = sharp(boxDistance(point.sub(vec2(ICON_X, 0)), vec2(ICON_WIDTH / 2, ICON_HEIGHT / 2)));
const lines = sharp(boxDistance(vec2(point.x.abs().sub(LINES_X), point.y), vec2(2, CARD_HEIGHT / 2)));

const brown = color(BROWN);
const cream = color(CREAM);
const paper = color(PAPER);
const darkPlate = color(DARK_PLATE);
const iconPlate = color("#a8a48d");

interface CardProps {
  title: string;
  /** Two lines under the title. */
  details: [string, string];
  /** Opacity of the picture, around its middle. */
  iconNode: Node<"float">;
  chosen: boolean;
  /** Without these the pointer goes through. */
  onPointerOver?: () => void;
  onPointerOut?: () => void;
  onClick?: () => void;
}

/** A wide plate with a picture and a text, around its middle. It fills with brown from the left when it is chosen. */
export default function Card({ title, details, iconNode, chosen, ...handlers }: CardProps) {
  const { opacity } = useFade();
  const filled = useFill(chosen);

  const { colorNode, opacityNode } = useMemo(() => {
    const fill = step(point.x.add(CARD_WIDTH / 2), filled.mul(CARD_WIDTH * 1.01));
    const face = mix(mix(paper, darkPlate, fill), mix(iconPlate, paper, fill), icon);
    return {
      colorNode: mix(brown, mix(face, mix(brown, cream, fill), lines), plate),
      opacityNode: max(plate.mul(mix(0.85, 1, fill)), shadow.mul(filled)).mul(opacity),
    };
  }, [opacity, filled]);

  const text = { color: chosen ? CREAM : BROWN, anchor: "left" } as const;

  return (
    <>
      <mesh renderOrder={BACK_LAYER} {...handlers}>
        <planeGeometry args={[CARD_WIDTH + 2 * MARGIN, CARD_HEIGHT + 2 * MARGIN]} />
        <meshBasicNodeMaterial
          colorNode={colorNode}
          opacityNode={opacityNode}
          transparent
          depthTest={false}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      <Shape
        // A new one for each picture, as materials keep the nodes they started with
        key={iconNode.id}
        width={ICON_WIDTH}
        height={ICON_HEIGHT}
        color={BROWN}
        opacityNode={iconNode}
        position={[ICON_X, 0, 0]}
      />

      <Label {...text} size={28} letterSpacing={3} position={[TEXT_X, 25, 0]}>
        {title}
      </Label>
      {details.map((line, index) => (
        <Label key={index} {...text} size={18} letterSpacing={1.3} position={[TEXT_X + 1, -5 - 23 * index, 0]}>
          {line}
        </Label>
      ))}
    </>
  );
}
