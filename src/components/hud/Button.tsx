import { useMemo } from "react";
import { Color } from "three";
import { color, max, mix, positionGeometry, smoothstep, step, uniform, vec2 } from "three/tsl";
import { useFade } from "../world-ui/fadeContext";
import Label from "../world-ui/Label";
import { boxDistance } from "../world-ui/shapes";
import { BACK_LAYER, BROWN, CREAM, DARK_PLATE, LIGHT } from "../world-ui/theme";
import { sharp } from "./units";
import useFill from "./useFill";

export const BUTTON_HEIGHT = 48;
export const BUTTON_TEXT = { size: 27, letterSpacing: 2 };

const HALF_HEIGHT = BUTTON_HEIGHT / 2;
/** Of the lines and the shadow around a chosen button. */
const MARGIN = 10;
const PAPER_OPACITY = 0.2;

const brown = color(BROWN);
const cream = color(CREAM);
const chosenPlate = color(DARK_PLATE);

interface ButtonProps {
  text: string;
  chosen: boolean;
  width: number;
  /** How much longer it gets when it is chosen. */
  extension?: number;
  /** Lines over and under it when it is chosen. */
  outlined?: boolean;
  /** See-through, for the pages. */
  onPaper?: boolean;
  /** Without these the pointer goes through. */
  onPointerOver?: () => void;
  onPointerOut?: () => void;
  onClick?: () => void;
}

/** A plate that fills with brown from the left when it is chosen. It starts at the middle of its left edge. */
export default function Button({
  text,
  chosen,
  width,
  extension = 0,
  outlined = true,
  onPaper = false,
  ...handlers
}: ButtonProps) {
  const { opacity } = useFade();
  const filled = useFill(chosen);
  const middle = (width + extension) / 2;

  const { colorNode, opacityNode } = useMemo(() => {
    // Uniforms, so every button shares one shader
    const point = positionGeometry.xy.add(vec2(uniform(middle), 0));
    const length = uniform(width).add(uniform(extension).mul(filled));
    const fromMiddle = point.sub(vec2(length.div(2), 0));
    const halfSize = vec2(length.div(2), HALF_HEIGHT);

    const plate = sharp(boxDistance(fromMiddle, halfSize));
    const square = sharp(boxDistance(point.sub(vec2(22, 0)), vec2(12, 12)));
    const lines = sharp(
      boxDistance(vec2(fromMiddle.x, fromMiddle.y.abs().sub(HALF_HEIGHT + 6.3)), vec2(length.div(2), 1.3)),
    ).mul(uniform(outlined ? 1 : 0));
    const shadow = smoothstep(-3, 7, boxDistance(fromMiddle.sub(vec2(3, -3)), halfSize)).oneMinus().mul(0.45);

    const fill = step(point.x, length.mul(filled).mul(1.01));
    const face = mix(uniform(new Color(onPaper ? BROWN : LIGHT)), chosenPlate, fill);
    const faceOpacity = max(mix(uniform(onPaper ? PAPER_OPACITY : 1), 1, fill), square);
    return {
      colorNode: mix(brown, mix(face, mix(brown, cream, filled), square), plate),
      opacityNode: max(plate.mul(faceOpacity), max(lines, shadow).mul(filled)).mul(opacity),
    };
  }, [opacity, filled, middle, width, extension, outlined, onPaper]);

  return (
    <>
      <mesh position-x={middle} renderOrder={BACK_LAYER} {...handlers}>
        <planeGeometry args={[width + extension + 2 * MARGIN, BUTTON_HEIGHT + 2 * MARGIN]} />
        <meshBasicNodeMaterial
          colorNode={colorNode}
          opacityNode={opacityNode}
          transparent
          depthTest={false}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      <Label {...BUTTON_TEXT} color={chosen ? CREAM : BROWN} anchor="left" position={[45, 0, 0]}>
        {text}
      </Label>
    </>
  );
}
