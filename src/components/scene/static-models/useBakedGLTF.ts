import { useGLTF } from "@react-three/drei";
import { useLayoutEffect } from "react";
import { DoubleSide, RedFormat, type MeshStandardMaterial } from "three";
import type { GLTF } from "three/examples/jsm/Addons.js";
import { GLTF_OPTIONS } from "../../loading/gltfOptions";
import { bakedOcclusion } from "./bakedOcclusion";

/** Loads a model with ambient occlusion baked by `assets/bake-ao.py`. */
export default function useBakedGLTF<T extends GLTF & { materials: Record<string, MeshStandardMaterial> }>(path: string) {
  const model = useGLTF(path, GLTF_OPTIONS) as unknown as T;

  useLayoutEffect(() => {
    for (const material of Object.values(model.materials)) {
      // Occlusion is read from red only, and one channel takes a quarter of the memory
      if (material.aoMap) material.aoMap.format = RedFormat;
      // three keeps the nodes when it makes a node material of this one
      Object.assign(material, { aoNode: bakedOcclusion });
      // With back faces only, light leaks in stripes into narrow gaps
      material.shadowSide = DoubleSide;
    }
  }, [model]);

  return model;
}
