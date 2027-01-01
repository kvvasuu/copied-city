import { DataTexture, FloatType, NearestFilter, RedFormat, type BufferGeometry } from "three";

/** Cells along each side, and from the middle of the city to the edge in meters. */
export const CELLS = 1024;
export const EXTENT = 60;
export const CELL_SIZE = (2 * EXTENT) / CELLS;

const heights = new Float32Array(CELLS * CELLS);

/** How high the city is in each cell, seen from above. Under a roof that is the roof. */
export const heightMap = new DataTexture(heights, CELLS, CELLS, RedFormat, FloatType);
heightMap.minFilter = heightMap.magFilter = NearestFilter;

const toCell = (value: number) => (value + EXTENT) / CELL_SIZE - 0.5;
const firstCell = (a: number, b: number, c: number) => Math.max(Math.ceil(Math.min(a, b, c)), 0);
const lastCell = (a: number, b: number, c: number) => Math.min(Math.floor(Math.max(a, b, c)), CELLS - 1);

/** Draws the triangles into the map, each cell as high as the highest one there. */
export function drawHeightMap(geometries: BufferGeometry[]) {
  heights.fill(-1);
  for (const { attributes, index } of geometries) {
    const { position } = attributes;
    for (let i = 0; i < index!.count; i += 3) {
      const [a, b, c] = [index!.getX(i), index!.getX(i + 1), index!.getX(i + 2)];
      const [ax, bx, cx] = [toCell(position.getX(a)), toCell(position.getX(b)), toCell(position.getX(c))];
      const [az, bz, cz] = [toCell(position.getZ(a)), toCell(position.getZ(b)), toCell(position.getZ(c))];
      const [ay, by, cy] = [position.getY(a), position.getY(b), position.getY(c)];
      // Walls are lines from above
      const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (Math.abs(area) < 1e-9) continue;

      const lastX = lastCell(ax, bx, cx);
      const lastZ = lastCell(az, bz, cz);
      for (let z = firstCell(az, bz, cz); z <= lastZ; z++) {
        for (let x = firstCell(ax, bx, cx); x <= lastX; x++) {
          const toB = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / area;
          const toC = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / area;
          if (toB < 0 || toC < 0 || toB + toC > 1) continue;
          const cell = z * CELLS + x;
          heights[cell] = Math.max(heights[cell], ay + toB * (by - ay) + toC * (cy - ay));
        }
      }
    }
  }
  heightMap.needsUpdate = true;
}
