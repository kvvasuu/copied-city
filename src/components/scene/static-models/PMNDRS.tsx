import { useGLTF } from "@react-three/drei";
import { degreesToRadians } from "math";
import { useEffect } from "react";
import { Mesh, MeshStandardMaterial, Vector3, type Vector3Tuple } from "three";
import type { GLTF } from "three/examples/jsm/Addons.js";
import { Position } from "../../../ecs/traits";
import { Lockable } from "../../../targeting/traits";
import { world } from "../../../world";
import StaticCollider from "../../collision/StaticCollider";
import { GLTF_OPTIONS } from "../../loading/gltfOptions";
import useBakedGLTF from "./useBakedGLTF";

type GLTFResult = GLTF & {
  nodes: {
    pmndrs: Mesh;
  };
  materials: {
    PMNDRS: MeshStandardMaterial;
  };
};

const MODEL = `${import.meta.env.BASE_URL}models/PMNDRS.glb`;

useGLTF.preload(MODEL, GLTF_OPTIONS);

const POSITION: Vector3Tuple = [42, 0, -15];

export default function PMNDRS() {
  const { nodes, materials } = useBakedGLTF<GLTFResult>(MODEL);

  useEffect(() => {
    const entity = world.spawn(Lockable({ height: 3.8 }), Position(new Vector3(...POSITION)));
    return () => entity.destroy();
  }, []);

  return (
    <StaticCollider>
      <group scale={0.6} dispose={null} position={POSITION} rotation={[0, degreesToRadians(-5), 0]}>
        <mesh geometry={nodes.pmndrs.geometry} material={materials.PMNDRS} receiveShadow castShadow />
      </group>
    </StaticCollider>
  );
}
