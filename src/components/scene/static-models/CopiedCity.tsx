/// <reference types="vite/client" />
import { useGLTF } from "@react-three/drei";
import { createRef, type JSX } from "react";
import { Mesh, MeshStandardMaterial } from "three";
import type { GLTF } from "three/examples/jsm/Addons.js";
import { TOWER_POSITION } from "../../../tower/config";
import StaticCollider from "../../collision/StaticCollider";
import { GLTF_OPTIONS } from "../../loading/gltfOptions";
import TowerNode from "./TowerNode";
import useBakedGLTF from "./useBakedGLTF";

type GLTFResult = GLTF & {
  nodes: {
    Buildings: Mesh;
    Collider: Mesh;
    Ground: Mesh;
  };
  materials: {
    white: MeshStandardMaterial;
    ground: MeshStandardMaterial;
  };
};

const MODEL = `${import.meta.env.BASE_URL}models/copied-city.glb`;

useGLTF.preload(MODEL, GLTF_OPTIONS);

export const useCity = () => useBakedGLTF<GLTFResult>(MODEL);

/** The simpler, hidden shape of the city that the player can't go through. */
export const cityCollider = createRef<Mesh>();

export default function CopiedCity(props: JSX.IntrinsicElements["group"]) {
  const { nodes, materials } = useCity();

  return (
    <group {...props} dispose={null}>
      <StaticCollider>
        <mesh ref={cityCollider} geometry={nodes.Collider.geometry} visible={false} />
        <TowerNode position={TOWER_POSITION} />
      </StaticCollider>
      <mesh geometry={nodes.Buildings.geometry} material={materials.white} receiveShadow castShadow />
    </group>
  );
}

export function Ground() {
  const { nodes, materials } = useCity();

  return <mesh geometry={nodes.Ground.geometry} material={materials.ground} receiveShadow dispose={null} />;
}
