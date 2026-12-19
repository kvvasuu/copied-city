import { Vector3, type Vector3Tuple } from "three";
import { color, Fn, mix, uniform } from "three/tsl";
import type { Node } from "three/webgpu";

export const SUN_POSITION: Vector3Tuple = [35, 35, 25];

/** Far over 1, as tone mapping turns plain white to gray. */
const WHITE: Vector3Tuple = [4, 4, 4];
/** The light from the side of the sun and from the opposite one. */
const SUNNY_SIDE = "#d3cdc8";
const DARK_SIDE = "#656457";

const toSun = uniform(new Vector3(...SUN_POSITION).normalize());

/** Lights surfaces from all around, so also in the shadow. */
const environment = Fn((builder) => {
  // Where the light comes from: along the normal, or the reflection for highlights
  const direction = (builder.context as { getUV: () => Node<"vec3"> }).getUV();
  return mix(color(DARK_SIDE), color(SUNNY_SIDE), direction.dot(toSun).mul(0.5).add(0.5));
})();

/** A white background and the light that comes with it. */
export default function Sky() {
  return (
    <>
      <color args={WHITE} attach="background" />
      <primitive object={environment} attach="environmentNode" />
    </>
  );
}
