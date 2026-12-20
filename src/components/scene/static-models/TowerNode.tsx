import { useGLTF } from "@react-three/drei";
import { useMemo, type JSX } from "react";
import { Mesh, MeshStandardMaterial } from "three";
import type { GLTF } from "three/examples/jsm/Addons.js";
import { GLTF_OPTIONS } from "../../loading/gltfOptions";
import { NEVER } from "../interactive/eventProgress";
import shatter from "./shatter";
import TowerHologram from "./TowerHologram";
import createTowerMaterial, { HEIGHT, PIECES, SCALE } from "./towerMaterial";
import useBakedGLTF from "./useBakedGLTF";
import useTowerLostAt from "./useTowerLostAt";

type GLTFResult = GLTF & {
  nodes: {
    Cylinder002: Mesh;
  };
  materials: {
    TowerNode: MeshStandardMaterial;
  };
};

const MODEL = `${import.meta.env.BASE_URL}models/TowerNode.glb`;

useGLTF.preload(MODEL, GLTF_OPTIONS);

export default function TowerNode(props: JSX.IntrinsicElements["group"]) {
  const { nodes, materials } = useBakedGLTF<GLTFResult>(MODEL);
  const geometry = useMemo(() => shatter(nodes.Cylinder002.geometry, PIECES), [nodes]);
  const material = useMemo(() => createTowerMaterial(materials.TowerNode), [materials]);
  const lostAt = useTowerLostAt();

  return (
    <group {...props} dispose={null}>
      <TowerHologram />
      <mesh
        geometry={geometry}
        material={material}
        position={[0, HEIGHT, 0]}
        scale={SCALE}
        userData-lostAt={lostAt}
        // Its pieces fly out of its bounds
        frustumCulled={lostAt === NEVER}
        castShadow
        receiveShadow
      />
    </group>
  );
}
