import type { MeshObstaclesThree } from "@pmndrs/klipp/three";
import { createRef } from "react";
import type { Object3D } from "three";

/** What stops the shots. */
export const shotObstacles = createRef<MeshObstaclesThree>();

/** Lets one more object stop the shots, also a hidden one. A `ref` that undoes it on unmount. */
export function blockShots(object: Object3D | null) {
  const obstacles = shotObstacles.current;
  if (!object || !obstacles) return;

  const update = (objects: Object3D[]) => {
    obstacles.objects = objects;
    obstacles.needsUpdate = true;
  };

  update([...obstacles.objects, object]);
  return () => update(obstacles.objects.filter((other) => other !== object));
}
