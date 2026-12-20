import { SkinnedMesh, type Material, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

/** From the units of the model to meters. */
const SCALE = 0.16;

/** A copy of the pod. Makes one mesh of the parts of the model, as they share a material and bones. */
export default function createPod(scene: Object3D, changeMaterial: (material: Material) => Material) {
  const armature = SkeletonUtils.clone(scene).getObjectByName("Armature")!;
  armature.scale.setScalar(SCALE);
  const parts: SkinnedMesh[] = [];
  armature.traverse((child) => {
    if (child instanceof SkinnedMesh) parts.push(child);
  });
  for (const part of parts) part.removeFromParent();

  const [{ material, skeleton, bindMatrix }] = parts;
  const geometry = mergeGeometries(parts.map((part) => part.geometry));
  const mesh = new SkinnedMesh(geometry, changeMaterial(material as Material));
  mesh.bind(skeleton, bindMatrix);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  armature.add(mesh);
  return { armature, mesh };
}
