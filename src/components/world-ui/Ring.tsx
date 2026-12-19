import { atan, float, fract, length, max, positionGeometry, sin } from "three/tsl";
import { gameTime } from "../../gameClock";
import Shape from "./Shape";
import { coverage } from "./shapes";
import { RED } from "./theme";

const RADIUS = 22;
const THICKNESS = 5;
const GAP = 8;
const OPACITY = 0.6;
/** Clockwise, in radians per second. */
const SPEED = 0.6;
const THIRD = (2 * Math.PI) / 3;

const point = positionGeometry.xy;
const distance = length(point);
const band = distance
  .sub(RADIUS)
  .abs()
  .sub(THICKNESS / 2);
const turned = atan(point.x, point.y.negate()).add(gameTime.mul(SPEED));
/** From the middle of the nearest third. */
const angle = fract(turned.div(THIRD).add(0.5)).sub(0.5).mul(THIRD).abs();
const toGap = distance.mul(sin(float(THIRD / 2).sub(angle)));
const opacityNode = coverage(max(band, float(GAP / 2).sub(toGap))).mul(OPACITY);

const SIZE = 2 * RADIUS + THICKNESS + 2;

/** A ring of three parts. */
export default function Ring() {
  return <Shape width={SIZE} height={SIZE} color={RED} opacityNode={opacityNode} />;
}
