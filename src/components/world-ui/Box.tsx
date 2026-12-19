import { useMemo } from "react";
import { Vector2, type Vector3Tuple } from "three";
import { positionGeometry, uniform } from "three/tsl";
import Shape from "./Shape";
import { boxDistance, coverage } from "./shapes";
import { BACK_LAYER } from "./theme";

interface BoxProps {
  width: number;
  height: number;
  color: string;
  position?: Vector3Tuple;
  radius?: number;
  /** Width of the border, for a box without a fill. */
  border?: number;
  opacity?: number;
  renderOrder?: number;
}

export default function Box({
  width,
  height,
  radius = 0,
  border = Math.max(width, height),
  opacity = 1,
  renderOrder = BACK_LAYER,
  ...props
}: BoxProps) {
  // Uniforms, so every box shares one shader
  const opacityNode = useMemo(() => {
    const halfSize = uniform(new Vector2(width / 2 - radius, height / 2 - radius));
    const distance = boxDistance(positionGeometry.xy, halfSize).sub(uniform(radius));
    const inside = distance.add(uniform(border));
    return coverage(distance).mul(coverage(inside.negate())).mul(uniform(opacity));
  }, [width, height, radius, border, opacity]);

  return <Shape width={width} height={height} opacityNode={opacityNode} renderOrder={renderOrder} {...props} />;
}
