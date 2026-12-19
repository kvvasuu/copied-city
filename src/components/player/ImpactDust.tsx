import { useFrame } from "@react-three/fiber";
import { lerp, type Vec3 } from "math";
import { Vector3 } from "three";
import {
  cos,
  float,
  hash,
  instanceIndex,
  min,
  mix,
  modelScale,
  modelViewMatrix,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
  vec4,
} from "three/tsl";
import { SpriteNodeMaterial } from "three/webgpu";
import { kickUpDust, PUFFS, puffs } from "../../effects/dust";
import { characterStatus } from "../../player/characterStatus";
import useImpact from "./useImpact";

/** Sprites in each puff. */
const GRAINS = 48;
/** From the middle of the player to what it hit, in meters. */
const GROUND_DISTANCE = 1;
const WALL_DISTANCE = 0.3;
/** Sizes of the puffs, from the weakest impact to the hardest. */
const GROUND_SIZE = { min: 0.6, max: 1.2 };
const JUMP_SIZE = 0.9;
const WALL_SIZE = { min: 0.1, max: 0.6 };
/** Opacity of a puff of size 1. Smaller ones are fainter, and no one is denser than the second. */
const OPACITY = 0.4;
const MAX_OPACITY = 0.7;

const DOWN: Vec3 = [0, -1, 0];

/** A ring of dust around the sprite's z axis. It spreads as the sprite's `userData.age` goes from 0 to 1. */
function createDustMaterial() {
  const random = (seed: number) => hash(instanceIndex.add(seed * GRAINS));
  const age = uniform(1).onObjectUpdate(({ object }) => object?.userData.age);
  const spread = age.oneMinus().pow(3).oneMinus();
  // From big and slow to small and fast
  const fineness = random(0);

  const size = mix(0.6, 0.1, fineness).mul(mix(0.4, 1, spread));
  const angle = float(instanceIndex)
    .add(random(1))
    .mul((2 * Math.PI) / GRAINS);
  const radius = spread.mul(mix(0.2, 1.2, fineness)).add(random(3).mul(0.3));
  const height = spread.mul(random(2)).mul(0.4).add(size.div(2));
  const position = vec3(cos(angle).mul(radius), sin(angle).mul(radius), height);
  const distance = modelViewMatrix.mul(vec4(position, 1)).xyz.length();

  const material = new SpriteNodeMaterial({ color: "#888377", depthWrite: false });
  material.positionNode = position;
  // Shrinks near the camera, where it would cover the whole screen
  material.scaleNode = size.mul(smoothstep(0.3, 0.8, distance));
  const softness = smoothstep(0, 0.5, uv().sub(0.5).length()).oneMinus();
  material.opacityNode = softness.mul(age.oneMinus()).mul(min(modelScale.x.mul(OPACITY), MAX_OPACITY));
  return material;
}

const dust = createDustMaterial();
const hit = new Vector3();

/** From what the player hit, this far `towards` it. */
function kickUp(towards: Vec3, distance: number, size: number) {
  hit.fromArray(towards).setLength(distance).add(characterStatus.position);
  kickUpDust(hit, characterStatus.position, size);
}

/** Draws the dust, and kicks it up when the player jumps, dashes, lands or hits a wall. */
export default function ImpactDust() {
  useImpact((lost, strength) => {
    const landed = lost[1] !== 0;
    const { min, max } = landed ? GROUND_SIZE : WALL_SIZE;
    // Squared, as `strength` is already high for medium impacts
    kickUp(lost, landed ? GROUND_DISTANCE : WALL_DISTANCE, lerp(min, max, strength ** 2));
  });

  useFrame(
    () => {
      const { jumped, dashed, inputDir } = characterStatus;
      if (jumped) kickUp(DOWN, GROUND_DISTANCE, JUMP_SIZE);
      if (dashed) kickUp([-inputDir.x, 0, -inputDir.z], WALL_DISTANCE, WALL_SIZE.max);
    },
    // In each step of the character controller
    { phase: "physics", after: "character" },
  );

  useFrame(({ delta }) => {
    for (const puff of puffs.current?.children ?? []) {
      if (puff.userData.age >= 1) continue;
      puff.userData.age += delta / puff.userData.duration;
      puff.visible = puff.userData.age < 1;
    }
  });

  return (
    <group ref={puffs}>
      {Array.from({ length: PUFFS }, (_, i) => (
        <sprite key={i} material={dust} count={GRAINS} visible={false} frustumCulled={false} userData-age={1} />
      ))}
    </group>
  );
}
