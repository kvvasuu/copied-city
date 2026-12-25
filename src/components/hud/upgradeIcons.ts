import type { Vector2Tuple } from "three";
import { atan, cos, dot, fract, length, max, min, positionGeometry, sin, vec2 } from "three/tsl";
import type { Node } from "three/webgpu";
import type { ChoiceName } from "../../upgrades/config";
import { sharp } from "./units";

const point = positionGeometry.xy;

/** Three shots, with a dot behind each. */
function shots() {
  const shot = (x: number, y: number) => {
    const { x: along, y: across } = point.sub(vec2(x, y));
    const body = length(vec2(max(along.abs().sub(10), 0), across)).sub(3.5);
    return min(body, length(vec2(along.add(22), across)).sub(2.5));
  };
  return min(min(shot(4, 16), shot(12, 0)), shot(-4, -16));
}

/** A star with eight points and a hole. */
function star(x: number, y: number, radius: number) {
  const sector = Math.PI / 4;
  const fromMiddle = point.sub(vec2(x, y));
  const distance = length(fromMiddle);
  const angle = fract(atan(fromMiddle.y, fromMiddle.x).div(sector).add(0.5)).sub(0.5).mul(sector).abs();
  const folded = vec2(cos(angle), sin(angle)).mul(distance);
  const points = dot(folded.sub(vec2(radius, 0)), vec2(0.315, 0.949));
  return max(points, distance.sub(radius * 0.18).negate());
}

/** An arrow that goes around, clockwise. */
function recharge() {
  const radius = 19;
  /** From the middle of the gap to its ends, in radians. */
  const gap = 0.65;
  const end = vec2(Math.cos(gap), Math.sin(gap));

  // With the gap on the right. It is drawn turned up by an eighth.
  const turned = vec2(point.x.add(point.y), point.y.sub(point.x)).mul(Math.SQRT1_2);
  const toGap = atan(turned.y, turned.x).abs().sub(gap).negate().mul(radius);
  const ring = max(length(turned).sub(radius).abs().sub(2.5), toGap);

  const fromEnd = turned.sub(end.mul(radius));
  const ahead = dot(fromEnd, vec2(end.y, end.x.negate()));
  const aside = dot(fromEnd, end).abs();
  const head = max(ahead.negate(), dot(vec2(ahead.sub(12), aside), vec2(0.6, 0.8)));
  return min(ring, head);
}

/** A line with round ends, and the same one turned upside down. */
export function lines(from: Vector2Tuple, to: Vector2Tuple, radius: number) {
  const way = vec2(to[0] - from[0], to[1] - from[1]);
  const fromStart = vec2(point.x, point.y.abs()).sub(vec2(...from));
  const along = dot(fromStart, way).div(dot(way, way)).clamp(0, 1);
  return length(fromStart.sub(way.mul(along))).sub(radius);
}

/** Two arrowheads, one after the other. */
const twoDashes = () => min(lines([-1, 0], [-17, 18], 4), lines([18, 0], [2, 18], 4));

/** A big star that sets off two small ones. */
const chain = () => min(min(star(-13, 3, 20), star(14, 15, 12)), star(16, -13, 14));

/** An arrow through a gap in a wall. */
function pierce() {
  const arrow = min(lines([-28, 0], [26, 0], 3), lines([28, 0], [17, 11], 3));
  return min(arrow, lines([-4, 13], [-4, 25], 4));
}

/** A plus. */
function plus() {
  const { x, y } = point.abs();
  const across = max(x.sub(24), y.sub(8));
  const up = max(x.sub(8), y.sub(24));
  return min(across, up);
}

/** Opacities for the plates of the cards, around their middle. */
export const upgradeIcons: Record<ChoiceName, Node<"float">> = {
  fireRate: sharp(shots()),
  damage: sharp(star(0, 0, 28)),
  dash: sharp(recharge()),
  dashReset: sharp(twoDashes()),
  chainReaction: sharp(chain()),
  piercing: sharp(pierce()),
  repair: sharp(plus()),
};
