import { atan, cos, dot, fract, length, max, min, positionGeometry, sin, vec2 } from "three/tsl";
import type { Node } from "three/webgpu";
import type { UpgradeName } from "../../upgrades/config";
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
function hit() {
  const sector = Math.PI / 4;
  const distance = length(point);
  const angle = fract(atan(point.y, point.x).div(sector).add(0.5)).sub(0.5).mul(sector).abs();
  const folded = vec2(cos(angle), sin(angle)).mul(distance);
  const star = dot(folded.sub(vec2(28, 0)), vec2(0.315, 0.949));
  return max(star, distance.sub(5).negate());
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

/** Opacities for the plates of the cards, around their middle. */
export const upgradeIcons: Record<UpgradeName, Node<"float">> = {
  fireRate: sharp(shots()),
  damage: sharp(hit()),
  dash: sharp(recharge()),
};
