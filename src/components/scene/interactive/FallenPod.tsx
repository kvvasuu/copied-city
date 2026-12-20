import { useGLTF } from "@react-three/drei";
import type { Entity } from "koota";
import { useQueryFirst } from "koota/react";
import { degreesToRadians } from "math";
import { useMemo } from "react";
import { BoxGeometry, Euler, Quaternion, type Material, type Object3D, type Vector3Tuple } from "three";
import {
  color,
  exp,
  fract,
  materialColor,
  materialMetalness,
  materialRoughness,
  mix,
  mx_noise_float,
  normalWorldGeometry,
  positionGeometry,
  positionWorld,
  smoothstep,
  vec3,
} from "three/tsl";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { Position } from "../../../ecs/traits";
import { IsFallenPod } from "../../../fallenPod/traits";
import { gameTime } from "../../../gameClock";
import { blockShots } from "../../../shooting/obstacles";
import StaticCollider from "../../collision/StaticCollider";
import InteractionHint from "../../interaction/InteractionHint";
import { GLTF_OPTIONS } from "../../loading/gltfOptions";
import createPod from "../../player/createPod";

const toRadians = ([x, y, z]: Vector3Tuple) =>
  [degreesToRadians(x), degreesToRadians(y), degreesToRadians(z)] as const;

/** Its front to the way out between the columns, leaning back on the wall. In degrees, like the turns of the bones. */
const LEAN = toRadians([-38, -113, -14]);
/** From the usual pose, so that the arms lie on the floor. */
const TURNS: Record<string, Vector3Tuple> = {
  "Arm-L": [75, -67, 10],
  "Arm-L-lower": [12, -4, -4],
  "Elbow-L": [7, -1, -2],
  "Hand-L": [0, 0, -2],
  "Arm-R": [20, 6, -83],
  "Arm-R-lower": [7, -10, -23],
  "Elbow-R": [-10, -3, 7],
  "Hand-R": [-31, 0, 12],
};

const DUST = "#a89f88";
const EYE_COLOR = "#ff9a3c";
/** On the front of the model, in its units. */
const EYE = vec3(0.71, -0.965, 0);
/** Between two blinks, in seconds, and how fast the light goes out. */
const BLINK_INTERVAL = 2.8;
const BLINK_DECAY = 4.5;

/** Darker than the player, with dust on what looks up, and an eye that still blinks. */
function createFallenMaterial(material: Material) {
  const fallen = new MeshStandardNodeMaterial().copy(material);
  const grain = mx_noise_float(positionWorld.mul(14)).mul(0.5);
  const dust = smoothstep(0.1, 0.9, normalWorldGeometry.y.add(grain)).mul(0.75);
  fallen.colorNode = mix(materialColor.rgb.mul(0.45), color(DUST), dust);
  fallen.roughnessNode = mix(materialRoughness, 1, dust);
  fallen.metalnessNode = materialMetalness.mul(dust.oneMinus());

  const toEye = positionGeometry.distance(EYE);
  const light = smoothstep(0.05, 0.09, toEye).oneMinus().mul(5).add(smoothstep(0.05, 0.4, toEye).oneMinus().mul(0.12));
  const blink = exp(fract(gameTime.div(BLINK_INTERVAL)).mul(-BLINK_INTERVAL * BLINK_DECAY));
  fallen.emissiveNode = color(EYE_COLOR).mul(light).mul(blink);
  return fallen;
}

function createFallenPod(scene: Object3D) {
  const { armature, mesh } = createPod(scene, createFallenMaterial);
  for (const bone of mesh.skeleton.bones) {
    // Meshes share names with their bones, and GLTFLoader adds a number to one of them
    const turn = TURNS[bone.name.replace(/_\d+$/, "")];
    if (turn) bone.quaternion.multiply(new Quaternion().setFromEuler(new Euler(...toRadians(turn))));
  }
  return armature;
}

/** Around the body, without the arms. In meters. */
const bodyGeometry = new BoxGeometry(0.5, 0.7, 0.5);

function Remains({ entity }: { entity: Entity }) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/pod.glb`, GLTF_OPTIONS);
  const armature = useMemo(() => createFallenPod(scene), [scene]);

  return (
    <group position={entity.get(Position)}>
      <InteractionHint entity={entity} labelPosition={[-0.2, 0.75, -0.1]} showLine={false} />
      <group rotation={[...LEAN, "YXZ"]} dispose={null}>
        {/* The front of the model is on its side */}
        <primitive object={armature} rotation-y={degreesToRadians(-90)} />
      </group>
      <StaticCollider>
        <mesh ref={blockShots} geometry={bodyGeometry} position={[-0.08, 0.2, -0.04]} visible={false} />
      </StaticCollider>
    </group>
  );
}

/** Someone who already tried, in a corner that the player doesn't have to visit. */
export default function FallenPod() {
  const entity = useQueryFirst(IsFallenPod);

  return entity && <Remains entity={entity} />;
}
