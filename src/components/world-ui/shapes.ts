import { clamp, float, fwidth, length, max, min } from "three/tsl";
import type { Node } from "three/webgpu";

/** Signed distance to a rectangle around the origin. */
export function boxDistance(point: Node<"vec2">, halfSize: Node<"vec2">) {
  const q = point.abs().sub(halfSize);
  return length(max(q, 0)).add(min(max(q.x, q.y), 0));
}

/** Opacity of a shape from its signed distance, with an edge one pixel wide at any size. */
export function coverage(distance: Node<"float">) {
  return clamp(float(0.5).sub(distance.div(fwidth(distance))), 0, 1);
}
