import { dot, length, max, min, positionGeometry, vec2 } from "three/tsl";
import Shape from "../world-ui/Shape";
import { boxDistance, coverage } from "../world-ui/shapes";
import { BROWN, FRONT_LAYER } from "../world-ui/theme";

const SIZE = 39;

/** In the units it was drawn in, 200 wide, with the lower half mirrored. */
const point = positionGeometry.xy.mul(200 / SIZE);
const half = vec2(point.x, point.y.abs());
const back = dot(half.sub(vec2(-99, 0)), vec2(-0.619, 0.785));
const front = dot(half.sub(vec2(97.6, 0)), vec2(0.315, 0.949));
const hole = length(half.sub(vec2(-50, 0))).sub(10.4);
const square = boxDistance(half.sub(vec2(89, 62.5)), vec2(9.8, 9.8));
const opacityNode = coverage(min(max(max(back, front), hole.negate()), square));

/** The pointer next to the chosen button. */
export default function Marker() {
  return <Shape width={SIZE} height={SIZE} color={BROWN} opacityNode={opacityNode} renderOrder={FRONT_LAYER} />;
}
