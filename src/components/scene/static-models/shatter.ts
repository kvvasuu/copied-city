import { Float32BufferAttribute, Triangle, Vector3, type BufferGeometry } from "three";

const triangle = new Triangle();

/**
 * Splits a mesh into about as big pieces, as many as `count`, which a shader can move on their own. The `piece` of each
 * vertex is the middle of its piece, and the number of that.
 */
export default function shatter(source: BufferGeometry, count: number) {
  const geometry = source.toNonIndexed();
  const { position } = geometry.attributes;
  const middles = Array.from({ length: position.count / 3 }, (_, i) => {
    triangle.setFromAttributeAndIndices(position, 3 * i, 3 * i + 1, 3 * i + 2);
    return triangle.getMidpoint(new Vector3());
  });

  // Each piece starts at the triangle the farthest from the others, and takes all that are closer to it
  const pieces = new Uint16Array(middles.length);
  const distances = new Float32Array(middles.length).fill(Infinity);
  for (let piece = 0; piece < count; piece++) {
    const start = middles[distances.indexOf(Math.max(...distances))];
    middles.forEach((middle, i) => {
      const distance = middle.distanceTo(start);
      if (distance >= distances[i]) return;
      distances[i] = distance;
      pieces[i] = piece;
    });
  }

  const sums = Array.from({ length: count }, () => ({ middle: new Vector3(), triangles: 0 }));
  middles.forEach((middle, i) => {
    const sum = sums[pieces[i]];
    sum.middle.add(middle);
    sum.triangles++;
  });

  const values = Array.from(pieces).flatMap((piece) => {
    const { middle, triangles } = sums[piece];
    const { x, y, z } = middle;
    return Array(3).fill([x / triangles, y / triangles, z / triangles, piece]).flat();
  });
  geometry.setAttribute("piece", new Float32BufferAttribute(values, 4));
  // The colliders read it
  geometry.setIndex(Array.from({ length: position.count }, (_, i) => i));
  return geometry;
}
