import { useGLTF } from "@react-three/drei";
import { useEffect, type JSX } from "react";
import { Mesh, MeshStandardMaterial, Vector3, type Vector3Tuple } from "three";
import type { GLTF } from "three/examples/jsm/Addons.js";
import { Health, IsTower, LastHit } from "../../../combat/traits";
import { Position } from "../../../ecs/traits";
import { world } from "../../../world";
import TowerHologram from "./TowerHologram";
import useBakedGLTF from "./useBakedGLTF";

type GLTFResult = GLTF & {
  nodes: {
    Cylinder002: Mesh;
  };
  materials: {
    TowerNode: MeshStandardMaterial;
  };
};

const MODEL = `${import.meta.env.BASE_URL}models/TowerNode.glb`;

useGLTF.preload(MODEL);

export const TOWER_POSITION: Vector3Tuple = [-32, 0, -4];

export default function TowerNode(props: JSX.IntrinsicElements["group"]) {
  const { nodes, materials } = useBakedGLTF<GLTFResult>(MODEL);

  useEffect(() => {
    const entity = world.spawn(IsTower, Health, LastHit, Position(new Vector3(...TOWER_POSITION)));
    return () => entity.destroy();
  }, []);

  return (
    <group {...props} dispose={null}>
      <TowerHologram />
      <mesh
        geometry={nodes.Cylinder002.geometry}
        material={materials.TowerNode}
        position={[0, 4.5, 0]}
        scale={2.6}
        castShadow
        receiveShadow
      />
    </group>
  );
}
