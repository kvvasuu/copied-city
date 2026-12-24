import { bool, cameraPosition, float, interleavedGradientNoise, screenCoordinate, smoothstep } from "three/tsl";
import type { MeshStandardNodeMaterial, Node } from "three/webgpu";

/** Turns something into grain as the camera gets close to its `middle`, or as its `presence` goes to 0. */
export default function dissolveNearCamera(
  material: MeshStandardNodeMaterial,
  middle: Node<"vec3">,
  presence: Node<"float"> = float(1),
) {
  const visibility = smoothstep(0.5, 0.9, cameraPosition.distance(middle)).mul(presence);
  material.maskNode = visibility.greaterThan(interleavedGradientNoise(screenCoordinate.xy));
  material.maskShadowNode = bool(true);
  return material;
}
