import { dot, length, max, min, positionGeometry, vec2 } from "three/tsl";
import Shape from "../world-ui/Shape";
import { BROWN } from "../world-ui/theme";
import { sharp } from "./units";

const WIDTH = 64;
const HEIGHT = 48;
/** Of the circle that the wings lie on. */
const CENTER_X = 22;
const RADIUS = 24;

/** The lower half is mirrored. */
const half = vec2(positionGeometry.x, positionGeometry.y.abs());
const front = dot(half.sub(vec2(-30, 0)), vec2(-0.298, 0.955));
const back = dot(half.sub(vec2(10, 0)), vec2(0.589, 0.808));
const fromCenter = half.sub(vec2(CENTER_X, 0));
const wings = max(length(fromCenter).sub(RADIUS).abs().sub(2), dot(fromCenter, vec2(0.844, 0.536)));
const point = length(half.sub(vec2(27, 0))).sub(4);
const opacityNode = sharp(min(min(max(front, back), wings), point));

/** Points to the left or to the right, from the chosen card to the next one. */
export default function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <group rotation-z={direction === "left" ? 0 : Math.PI}>
      <Shape width={WIDTH} height={HEIGHT} color={BROWN} opacityNode={opacityNode} />
    </group>
  );
}
