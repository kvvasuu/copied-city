import { triangleTree, type TriangleTree } from "@pmndrs/klipp";
import { vec3, type Vec3 } from "math";
import { box3, type Box3 } from "math/shapes";
import { Line3, Mesh, Triangle, Vector3, type Group, type Vector3Like } from "three";

/** Cosine of the steepest slope that counts as ground. */
const MIN_GROUND_NORMAL_Y = Math.cos(1);
/** Over the rubble and under everything else, in meters. */
const SEARCH_HEIGHT = 2;

const trees = new Set<TriangleTree>();

const triangle = new Triangle();
const box = box3.create();
const edge = new Line3();
const onAxis = new Vector3();
const onSurface = new Vector3();
const triangleNormal = new Vector3();
const a = vec3.create();
const b = vec3.create();
const c = vec3.create();
const start = vec3.create();
const above = new Vector3();

/** Makes the meshes under `root` solid where they are now. Returns a function that undoes it. */
export function registerCollider(root: Group) {
  const added: TriangleTree[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const { attributes, index } = object.geometry;
    const positions = attributes.position.clone().applyMatrix4(object.matrixWorld);
    added.push(triangleTree.create(positions.array, index.array));
  });

  for (const tree of added) trees.add(tree);
  return () => {
    for (const tree of added) trees.delete(tree);
  };
}

function visitNode(tree: TriangleTree, node: number, bounds: Box3, visit: () => void) {
  const { positions, triangles, boxes, nodes } = tree;
  for (let axis = 0; axis < 3; axis++) {
    if (boxes[node * 6 + axis] > bounds[axis + 3] || boxes[node * 6 + axis + 3] < bounds[axis]) return;
  }

  const first = nodes[node * 2];
  const count = nodes[node * 2 + 1];
  if (count === 0) {
    visitNode(tree, node + 1, bounds, visit);
    visitNode(tree, first, bounds, visit);
    return;
  }

  for (let i = first * 3; i < (first + count) * 3; i += 3) {
    triangle.a.fromArray(positions, triangles[i] * 3);
    triangle.b.fromArray(positions, triangles[i + 1] * 3);
    triangle.c.fromArray(positions, triangles[i + 2] * 3);
    visit();
  }
}

/** How deep the capsule is in a collider, `0` if it isn't. Sets `normal` to the shortest way out. */
export function findContact(axis: Line3, radius: number, normal: Vector3) {
  let closest = radius;
  const keepCloser = (from: Vector3, to: Vector3) => {
    const distance = from.distanceTo(to);
    if (distance >= closest) return;
    closest = distance;
    normal.subVectors(from, to).normalize();
  };

  box3.empty(box);
  box3.expandByPoint(box, box, axis.start.toArray(start));
  box3.expandByPoint(box, box, axis.end.toArray(start));
  box3.expandByMargin(box, box, radius);

  for (const tree of trees) {
    visitNode(tree, 0, box, () => {
      keepCloser(axis.start, triangle.closestPointToPoint(axis.start, onSurface));
      keepCloser(axis.end, triangle.closestPointToPoint(axis.end, onSurface));
      axis.distanceSqToLine3(edge.set(triangle.a, triangle.b), onAxis, onSurface);
      keepCloser(onAxis, onSurface);
      axis.distanceSqToLine3(edge.set(triangle.b, triangle.c), onAxis, onSurface);
      keepCloser(onAxis, onSurface);
      axis.distanceSqToLine3(edge.set(triangle.c, triangle.a), onAxis, onSurface);
      keepCloser(onAxis, onSurface);
    });
  }
  return radius - closest;
}

/** How far down from `from` a ball of `radius` finds ground, `Infinity` if not within `reach`. */
export function findGround(from: Vector3, radius: number, reach: number) {
  const way: Vec3 = [0, radius - reach, 0];
  let fraction = 1;

  from.toArray(start);
  box3.set(box, from.x - radius, from.y - reach, from.z - radius, from.x + radius, from.y, from.z + radius);

  for (const tree of trees) {
    visitNode(tree, 0, box, () => {
      if (triangle.getNormal(triangleNormal).y < MIN_GROUND_NORMAL_Y) return;
      triangle.a.toArray(a);
      triangle.b.toArray(b);
      triangle.c.toArray(c);
      fraction = triangleTree.sweep(a, b, c, start, way, radius, fraction);
    });
  }
  return fraction < 1 ? fraction * (reach - radius) + radius : Infinity;
}

/** The place under a point, on the ground or on the rubble that lies there. */
export function findPlace({ x, z }: Vector3Like) {
  const distance = findGround(above.set(x, SEARCH_HEIGHT, z), 0.1, SEARCH_HEIGHT + 1);
  return new Vector3(x, distance < Infinity ? SEARCH_HEIGHT - distance : 0, z);
}
