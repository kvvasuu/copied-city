import { useMemo } from "react";
import type { Vector3Tuple } from "three";
import type { Node } from "three/webgpu";
import { useFade } from "./fadeContext";
import { FRONT_LAYER } from "./theme";

interface ShapeProps {
  width: number;
  height: number;
  color: string;
  /** Draws the shape on the plane, see `coverage`. */
  opacityNode: Node<"float">;
  position?: Vector3Tuple;
  renderOrder?: number;
}

/** A flat shape drawn over the scene. */
export default function Shape({ width, height, color, opacityNode, position, renderOrder = FRONT_LAYER }: ShapeProps) {
  const { opacity } = useFade();
  const fadedOpacity = useMemo(() => opacityNode.mul(opacity), [opacityNode, opacity]);

  return (
    <mesh position={position} renderOrder={renderOrder}>
      <planeGeometry args={[width, height]} />
      <meshBasicNodeMaterial
        color={color}
        opacityNode={fadedOpacity}
        transparent
        depthTest={false}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
