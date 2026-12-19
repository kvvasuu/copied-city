import type { Object3D } from "three";

/** Shows everything in `scene`, so that hidden things get compiled too. Returns a function that puts it back. */
export default function showAll(scene: Object3D) {
  const snapshot = new Map<Object3D, { visible: boolean; frustumCulled: boolean }>();
  scene.traverse((object) => {
    snapshot.set(object, { visible: object.visible, frustumCulled: object.frustumCulled });
    object.visible = true;
    object.frustumCulled = false;
  });

  return () => {
    snapshot.forEach((saved, object) => {
      object.visible = saved.visible;
      object.frustumCulled = saved.frustumCulled;
    });
  };
}
