import { abs, length, max, min, mix, mod, round, select, sRGBTransferEOTF, step, vec2 } from "three/tsl";
import type { Node } from "three/webgpu";
import { IS_TOUCH } from "../../device";
import { useFade } from "../world-ui/fadeContext";
import { boxDistance } from "../world-ui/shapes";
import { BACK_LAYER, BROWN, PAPER } from "../world-ui/theme";
import { HINTS_BOTTOM } from "./KeyHints";
import { displayColor, edgeShadow } from "./screenEffects";
import { screenHeight, screenPoint, screenWidth, sharp, useHalfSize } from "./units";

const paper = displayColor(PAPER);
const brown = displayColor(BROWN);
const strip = displayColor("#e8e3c6");

/** Of the strip at the bottom, from the left and the right edge of the screen. The hints are in its middle. */
const STRIP_MARGIN = 62;
const STRIP_HEIGHT = 80;

/**
 * The lines across the paper at 45 degrees: where they cross the top of the screen, and how far from its top and its
 * bottom they end.
 */
const FROM_LEFT = [
  [-81, 86, 169],
  [0, 0, 0],
  [95, 0, 232],
];
/** They cross it as far from its right edge. */
const FROM_RIGHT = [
  [-1158, 133, 169],
  [-1068, 0, 0],
  [-985, 135, 95],
];

/** The rows of marks: how far the first one is from the edge, and about how far apart they are. */
const MARKS_MARGIN = 72;
const MARKS_STEP = 77;
/** From the top and from the bottom of the screen. */
const TOP_ROW = IS_TOUCH ? 14 : 38;
const BOTTOM_ROW = IS_TOUCH ? 38 : 66;

const { x, y } = screenPoint;
const fromRight = x.sub(screenWidth);
const fromBottom = screenHeight.sub(y);

function backgroundLines() {
  const diagonal = (along: Node<"float">, [start, top, bottom]: number[]) =>
    max(
      abs(along.sub(y).sub(start)).mul(Math.SQRT1_2).sub(1),
      min(y.sub(top), fromBottom.sub(bottom)).negate(),
    );
  const rings = (toCenter: Node<"float">) => abs(abs(toCenter.sub(597)).sub(7)).sub(1);

  return [
    ...FROM_LEFT.map((line) => diagonal(x, line)),
    ...FROM_RIGHT.map((line) => diagonal(fromRight, line)),
    rings(length(vec2(fromRight, fromBottom))),
  ].reduce((a, b) => min(a, b), rings(length(screenPoint)) as Node<"float">);
}

/** A line with a tick every step and three dots between them, at the top and at the bottom. */
function marks() {
  const row = y.sub(select(y.lessThan(fromBottom), TOP_ROW, screenHeight.sub(BOTTOM_ROW)));
  const width = screenWidth.sub(2 * MARKS_MARGIN);
  const cell = width.div(round(width.div(MARKS_STEP)));
  const fromFirst = x.sub(MARKS_MARGIN);

  const toMiddle = abs(mod(fromFirst, cell).sub(cell.div(2)));
  const ticks = boxDistance(vec2(cell.div(2).sub(toMiddle), row.sub(2.5)), vec2(5, 2.5));
  const dots = min(
    length(vec2(toMiddle.sub(7.8), row.sub(10.5))),
    length(vec2(toMiddle, row.sub(22.5))),
  ).sub(3.2);
  const inRow = step(abs(fromFirst.sub(width.div(2))), width.div(2).add(6));
  return max(sharp(abs(row).sub(1)), sharp(min(ticks, dots)).mul(inRow));
}

function paperColor() {
  const stripHalf = vec2(screenWidth.div(2).sub(STRIP_MARGIN), STRIP_HEIGHT / 2);
  const inStrip = screenPoint.sub(vec2(screenWidth.div(2), screenHeight.sub(HINTS_BOTTOM)));
  const fromStrip = x.sub(STRIP_MARGIN);
  const edge = min(abs(fromStrip.sub(7)).sub(7), abs(fromStrip.sub(23.5)).sub(1.5));
  const corner = boxDistance(vec2(inStrip.x.sub(stripHalf.x).add(23), inStrip.y.sub(23)), vec2(8, 8));

  const lined = mix(mix(paper, brown, sharp(backgroundLines()).mul(0.12)), brown, marks());
  if (IS_TOUCH) return lined.mul(edgeShadow.mul(0.4).oneMinus());

  const shaded = mix(lined, brown, sharp(boxDistance(inStrip.sub(vec2(3, 4)), stripHalf)).mul(0.5));
  const withStrip = mix(shaded, strip, sharp(boxDistance(inStrip, stripHalf)));
  const details = mix(withStrip, brown, sharp(max(min(edge, corner), boxDistance(inStrip, stripHalf))));
  return details.mul(edgeShadow.mul(0.4).oneMinus());
}

// The colors above are those of the screen, and `HudLayer` converts to them
const colorNode = sRGBTransferEOTF(paperColor()) as Node<"vec3">;

/** The background of a page, with a strip for hints at the bottom, which a phone doesn't need. */
export default function Paper() {
  const { halfWidth, halfHeight } = useHalfSize();
  const { opacity } = useFade();

  return (
    <mesh renderOrder={BACK_LAYER - 1}>
      <planeGeometry args={[2 * halfWidth, 2 * halfHeight]} />
      <meshBasicNodeMaterial
        colorNode={colorNode}
        opacityNode={opacity}
        transparent
        depthTest={false}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
