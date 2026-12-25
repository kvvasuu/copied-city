import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { floor, fract, min, positionGeometry, select, step, uniform, uv, vec2 } from "three/tsl";
import { IS_TOUCH } from "../../device";
import Shape from "../world-ui/Shape";
import { boxDistance } from "../world-ui/shapes";
import { CREAM } from "../world-ui/theme";
import { sharp } from "./units";

/** It goes from 0 to this. */
export const MAX_LEVEL = 20;

const CELL = IS_TOUCH ? 9 : 9.6;
const CELLS = MAX_LEVEL + 1;
export const SLIDER_WIDTH = CELLS * CELL;
/** With some room for the pointer, or for a finger. */
const HEIGHT = IS_TOUCH ? 63 : 44;

/** Half of the heights of what stands in a cell. */
const BAR = 9.5;
const CHOSEN_BAR = 14.5;
const DOT = 2.5;

const alongCells = uv().x.mul(CELLS);
const cell = floor(alongCells);
const x = fract(alongCells).sub(0.5).mul(CELL);
const { y } = positionGeometry;

/** Bars up to the level and dots after it, with marks over and under the normal one. */
function createNodes() {
  const level = uniform(0);
  const normal = uniform(0);
  const levelBar = uniform(BAR);

  const toLevel = cell.sub(level);
  const halfHeight = select(toLevel.abs().lessThan(0.5), levelBar, select(toLevel.lessThan(0), BAR, DOT));
  const marks = sharp(boxDistance(vec2(x, y.abs().sub(19.5)), vec2(2.5, 1.2)));
  const bars = sharp(boxDistance(vec2(x, y), vec2(2.3, halfHeight)));
  const opacityNode = min(bars.add(marks.mul(step(cell.sub(normal).abs(), 0.5))), 1);
  return { level, normal, levelBar, opacityNode };
}

export interface SliderProps {
  level: number;
  /** The level it starts with. */
  normal: number;
  onChange: (level: number) => void;
}

/** A row of bars to click or to drag along. */
export default function Slider({ level, normal, onChange, chosen }: SliderProps & { chosen: boolean }) {
  const [nodes] = useState(createNodes);

  useEffect(() => {
    nodes.level.value = level;
    nodes.normal.value = normal;
    nodes.levelBar.value = chosen ? CHOSEN_BAR : BAR;
  }, [nodes, level, normal, chosen]);

  const slide = ({ uv, nativeEvent }: ThreeEvent<PointerEvent>) => {
    if (!uv || !(nativeEvent.buttons & 1)) return;
    onChange(Math.min(Math.floor(uv.x * CELLS), MAX_LEVEL));
  };

  return (
    <group onPointerDown={slide} onPointerMove={slide}>
      <Shape width={SLIDER_WIDTH} height={HEIGHT} color={CREAM} opacityNode={nodes.opacityNode} />
    </group>
  );
}
