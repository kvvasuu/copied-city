import { length, min, positionGeometry, vec2 } from "three/tsl";
import Shape from "./Shape";
import { boxDistance, coverage } from "./shapes";
import { LIGHT } from "./theme";

/** One quarter, mirrored to the rest. */
const corner = positionGeometry.xy.abs();
const bar = boxDistance(corner.sub(vec2(55, 0)), vec2(4, 22));
const dot = length(corner.sub(vec2(40, 27.5))).sub(3);
const opacityNode = coverage(min(bar, dot));

export default function Crosshair() {
  return <Shape width={118} height={61} color={LIGHT} opacityNode={opacityNode} />;
}
