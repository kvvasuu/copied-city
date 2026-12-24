import { useGLTF } from "@react-three/drei";
import type { Entity } from "koota";
import { useQueryFirst } from "koota/react";
import { degreesToRadians } from "math";
import { useMemo } from "react";
import { BoxGeometry, type Material, type Object3D, type Vector3Tuple } from "three";
import { Position } from "../../../ecs/traits";
import { IsFallenPod } from "../../../fallenPod/traits";
import { blockShots } from "../../../shooting/obstacles";
import StaticCollider from "../../collision/StaticCollider";
import InteractionHint from "../../interaction/InteractionHint";
import { GLTF_OPTIONS } from "../../loading/gltfOptions";
import createPod from "../../player/createPod";
import { createFallenMaterial, getTurn, toRadians } from "../../player/fallenPod";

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

function createFallenPod(scene: Object3D) {
  const { armature, mesh } = createPod(scene, (material: Material) => createFallenMaterial(material));
  for (const bone of mesh.skeleton.bones) {
    const turn = getTurn(bone, TURNS);
    if (turn) bone.quaternion.multiply(turn);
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
