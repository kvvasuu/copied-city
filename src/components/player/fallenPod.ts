import { degreesToRadians } from "math";
import { Euler, Quaternion, type Bone, type Material, type Vector3Tuple } from "three";
import {
  color,
  exp,
  float,
  fract,
  materialColor,
  materialMetalness,
  materialRoughness,
  max,
  mix,
  mx_noise_float,
  normalWorldGeometry,
  positionGeometry,
  positionWorld,
  smoothstep,
  vec3,
} from "three/tsl";
import { MeshStandardNodeMaterial, type Node } from "three/webgpu";
import { gameTime } from "../../gameClock";

const DUST = "#a89f88";
const EYE_COLOR = "#ff9a3c";
/** On the front of the model, in its units. */
const EYE = vec3(0.71, -0.965, 0);
/** Between two blinks, in seconds, and how fast the light goes out. */
const BLINK_INTERVAL = 2.8;
const BLINK_DECAY = 4.5;

export const toRadians = ([x, y, z]: Vector3Tuple) =>
  [degreesToRadians(x), degreesToRadians(y), degreesToRadians(z)] as const;

/** How a bone turns from its usual pose, from a list of turns in degrees. */
export function getTurn(bone: Bone, turns: Record<string, Vector3Tuple>) {
  // Meshes share names with their bones, and GLTFLoader adds a number to one of them
  const turn = turns[bone.name.replace(/_\d+$/, "")];
  return turn && new Quaternion().setFromEuler(new Euler(...toRadians(turn)));
}

/**
 * Darker than the player, with dust on what looks up, and an eye that blinks while there is a `signal`. With `power` the
 * dust goes away and the eye stays on. Both go from 0 to 1.
 */
export function createFallenMaterial(
  material: Material,
  signal: Node<"float"> = float(1),
  power: Node<"float"> = float(0),
) {
  const fallen = new MeshStandardNodeMaterial().copy(material);
  const grain = mx_noise_float(positionWorld.mul(14)).mul(0.5);
  const dust = smoothstep(0.1, 0.9, normalWorldGeometry.y.add(grain)).mul(0.75).mul(power.oneMinus());
  fallen.colorNode = mix(materialColor.rgb.mul(mix(0.45, 0.75, power)), color(DUST), dust);
  fallen.roughnessNode = mix(materialRoughness, 1, dust);
  fallen.metalnessNode = materialMetalness.mul(dust.oneMinus());

  const toEye = positionGeometry.distance(EYE);
  const light = smoothstep(0.05, 0.09, toEye).oneMinus().mul(5).add(smoothstep(0.05, 0.4, toEye).oneMinus().mul(0.12));
  const blink = exp(fract(gameTime.div(BLINK_INTERVAL)).mul(-BLINK_INTERVAL * BLINK_DECAY));
  fallen.emissiveNode = color(EYE_COLOR).mul(light).mul(max(blink.mul(signal), power));
  return fallen;
}
