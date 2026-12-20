import {
  BufferGeometry,
  Float32BufferAttribute,
  Line3,
  Vector3,
  type Vector3Tuple,
  type Vector4Tuple,
} from "three";

/** What a piece moves with. */
export const HULL = 0;
export const TURRET = 1;
export const GUN = 2;
export const TRACK = 3;

/** What makes a piece fall off: one of the quarters of its life, from 0 to 3, its broken armor, or only its end. */
export const WITH_ARMOR = 4;
export const AT_THE_END = 5;

/** Of the loop of each track, in meters: its straight part, the radius at its ends and the height of its middle. */
export const LOOP = { straight: 3.5, radius: 0.6, height: 0.68 };
export const LOOP_LENGTH = 2 * LOOP.straight + 2 * Math.PI * LOOP.radius;
const LINKS = 26;

/** The middle of the core, and the height of the gun. In front of the middle of the turret. */
export const CORE = { y: 2.25, z: 1.15 };

type Color = [red: number, green: number, blue: number];
/** Dark like the other enemies, with light armor. */
const DARK: Color = [0.038, 0.034, 0.026];
const METAL: Color = [0.1, 0.092, 0.075];
const ARMOR: Color = [0.46, 0.42, 0.31];
const GLOW: Color = [0, 0, 0];

/** How far the edges of the pieces are cut off, in meters, and at most as a part of their shortest side. */
const CUT = 0.04;
const MAX_CUT = 0.3;
/** In place of the distance to an edge that isn't there, in meters. */
const NO_EDGE = 9;
/** For a side that is an edge itself. */
const ON_EDGE: Vector4Tuple = [0, 0, 0, 0];

/** From one corner to the opposite one. */
type Rect = [x0: number, x1: number, z0: number, z1: number];

interface Piece {
  color: Color;
  part: number;
  loss?: number;
  /** Shines red, from 0 to 1. */
  glow?: number;
}

/** Like x, y and z, as indices. */
const AXES = [0, 1, 2];

/** A dark tank with light armor around a glowing core, made of blocks with sloped sides. Its front is at higher z. */
export default function createTankGeometry() {
  const positions: number[] = [];
  /** How far each corner is from the four edges of its side, in meters. */
  const edges: number[] = [];
  const centers: number[] = [];
  const colors: number[] = [];
  const infos: number[] = [];
  let pieces = 0;

  const ab = new Vector3();
  const ac = new Vector3();

  /** Adds a flat side, turned away from the `middle` of its piece. */
  const face = (middle: Vector3, points: Vector3[], toEdges: Vector4Tuple[]) => {
    for (let i = 2; i < points.length; i++) {
      const [a, b, c] = [points[0], points[i - 1], points[i]];
      const outwards = ab.subVectors(b, a).cross(ac.subVectors(c, a)).dot(ac.subVectors(a, middle));
      for (const corner of outwards < 0 ? [0, i, i - 1] : [0, i - 1, i]) {
        positions.push(...points[corner]);
        edges.push(...toEdges[corner]);
      }
    }
  };

  /** Makes one piece of the sides since the last one. */
  const finish = ({ color, part, loss = AT_THE_END, glow = 0 }: Piece, center: Vector3Tuple) => {
    while (centers.length < positions.length) {
      centers.push(...center);
      colors.push(...color, color === ARMOR ? 1 : 0);
      infos.push(part, loss, glow, pieces);
    }
    pieces++;
  };

  /** A box between two heights, with one rectangle at its bottom and another one at its top. */
  const block = (piece: Piece, y0: number, y1: number, bottom: Rect, top: Rect = bottom, center?: Vector3Tuple) => {
    // The bits of their indices are their sides along x, y and z
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const rect = i & 2 ? top : bottom;
      return new Vector3(rect[i & 1], i & 2 ? y1 : y0, rect[2 + (i >> 2)]);
    });
    const next = (i: number, axis: number) => corners[i ^ (1 << axis)];
    const shortest = Math.min(...corners.flatMap((corner, i) => AXES.map((axis) => corner.distanceTo(next(i, axis)))));
    const cut = Math.min(CUT, shortest * MAX_CUT);
    /** The corner of the side across `axis`, which the cut edges make smaller. */
    const inset = (i: number, axis: number) => {
      const point = corners[i].clone();
      for (const other of AXES) {
        if (other !== axis) point.addScaledVector(ab.subVectors(next(i, other), corners[i]).normalize(), cut);
      }
      return point;
    };

    const middle = new Vector3();
    corners.forEach((corner) => middle.addScaledVector(corner, 1 / 8));
    for (const axis of AXES) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const around = [0, 1 << u, (1 << u) | (1 << v), 1 << v];
      for (const end of [0, 1 << axis]) {
        const points = around.map((i) => inset(i | end, axis));
        const lines = points.map((point, i) => new Line3(point, points[(i + 1) % 4]));
        const toEdges = points.map(
          (point) =>
            lines.map((line) => line.closestPointToPoint(point, false, ab).distanceTo(point)) as Vector4Tuple,
        );
        face(middle, points, toEdges);
      }
      // The cut edges along the axis
      for (const i of around) {
        const j = i | (1 << axis);
        face(middle, [inset(i, u), inset(j, u), inset(j, v), inset(i, v)], Array(4).fill(ON_EDGE));
      }
    }
    for (let i = 0; i < 8; i++) face(middle, AXES.map((axis) => inset(i, axis)), Array(3).fill(ON_EDGE));
    finish(piece, center ?? middle.toArray());
  };

  /** A round piece with its axis along x, y or z. `from` is the middle of one end. */
  const drum = (piece: Piece, axis: number, from: Vector3Tuple, length: number, radius: number, sides = 14) => {
    const cut = Math.min(CUT, length * MAX_CUT, radius * MAX_CUT);
    const start = new Vector3(...from);
    const place = (side: number, [along, distance]: number[]) => {
      const angle = (side / sides) * 2 * Math.PI;
      return new Vector3()
        .setComponent(axis, along)
        .setComponent((axis + 1) % 3, Math.cos(angle) * distance)
        .setComponent((axis + 2) % 3, Math.sin(angle) * distance)
        .add(start);
    };
    const rings = [
      [0, radius - cut],
      [cut, radius],
      [length - cut, radius],
      [length, radius - cut],
    ];
    const width = length - 2 * cut;
    const near: Vector4Tuple = [0, NO_EDGE, width, NO_EDGE];
    const far: Vector4Tuple = [width, NO_EDGE, 0, NO_EDGE];
    const hub: Vector4Tuple = [radius - cut, NO_EDGE, NO_EDGE, NO_EDGE];
    const rim: Vector4Tuple = [0, NO_EDGE, NO_EDGE, NO_EDGE];

    const middle = place(0, [length / 2, 0]);
    for (let i = 0; i < sides; i++) {
      for (let ring = 0; ring < 3; ring++) {
        const points = [
          place(i, rings[ring]),
          place(i + 1, rings[ring]),
          place(i + 1, rings[ring + 1]),
          place(i, rings[ring + 1]),
        ];
        face(middle, points, ring === 1 ? [near, near, far, far] : Array(4).fill(ON_EDGE));
      }
      for (const ring of [rings[0], rings[3]]) {
        face(middle, [place(0, [ring[0], 0]), place(i, ring), place(i + 1, ring)], [hub, rim, rim]);
      }
    }
    finish(piece, middle.toArray());
  };

  const mirror = ([x0, x1, z0, z1]: Rect): Rect => [-x1, -x0, z0, z1];

  /** The same on both sides. */
  const pair = (piece: Piece, y0: number, y1: number, bottom: Rect, top: Rect = bottom) => {
    block(piece, y0, y1, bottom, top);
    block(piece, y0, y1, mirror(bottom), mirror(top));
  };

  const hull = { color: DARK, part: HULL };
  const metal = { color: METAL, part: HULL };
  const turret = { color: DARK, part: TURRET };
  const gun = { color: METAL, part: GUN };
  const hullArmor = { color: ARMOR, part: HULL, loss: WITH_ARMOR };
  const turretArmor = { color: ARMOR, part: TURRET, loss: WITH_ARMOR };

  // Between the tracks, and over them
  block(hull, 0.4, 1.2, [-1.1, 1.1, -2.2, 2.1], [-1.1, 1.1, -2.3, 2.4]);
  block(hull, 1.2, 1.75, [-1.75, 1.75, -2.3, 2.4], [-1.3, 1.3, -1.9, 1.2]);
  drum(metal, 1, [0, 1.72, 0], 0.18, 1, 24);
  // Wheels, and what carries them
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.86;
    for (const x of [1.2, -1.82]) drum(metal, 0, [x, 0.68, z], 0.62, 0.4);
    for (const x of [1.1, -1.9]) drum(hull, 0, [x, 0.68, z], 0.8, 0.15, 10);
  }

  // Glacis in two parts, and the nose with its lights and hooks
  block(hullArmor, 1.3, 1.86, [-1.2, 0.36, 2.32, 2.44], [-0.95, 0.25, 1.3, 1.42]);
  block(hullArmor, 1.3, 1.86, [0.43, 1.2, 2.32, 2.44], [0.32, 0.95, 1.3, 1.42]);
  pair(hullArmor, 0.55, 1.2, [0.08, 1.05, 2.22, 2.34], [0.08, 1.05, 2.5, 2.62]);
  pair({ ...hullArmor, color: GLOW, glow: 0.6 }, 1, 1.07, [0.62, 0.94, 2.46, 2.57], [0.62, 0.94, 2.48, 2.6]);
  pair({ ...hullArmor, color: METAL }, 0.66, 0.8, [0.3, 0.42, 2.3, 2.56]);
  // Skirts and back. One of the skirts is a spare one without paint
  for (const [from, to] of [
    [-2.35, -0.95],
    [-0.87, 0.6],
    [0.68, 2.2],
  ]) {
    const bottom: Rect = [2, 2.1, from, to];
    const top: Rect = [1.86, 1.96, from + 0.06, to - 0.06];
    block(hullArmor, 0.72, 1.42, bottom, top);
    const spare = from > 0;
    block(spare ? { ...hullArmor, color: METAL } : hullArmor, spare ? 0.84 : 0.72, 1.42, mirror(bottom), mirror(top));
  }
  pair(hullArmor, 0.6, 1.5, [0.1, 1.6, -2.5, -2.38], [0.1, 1.45, -2.34, -2.22]);
  // Exhausts
  pair({ ...hull, glow: 0.5 }, 1.56, 1.66, [0.35, 0.95, -2.12, -2.02]);

  // The turret is widest in the middle
  block(turret, 1.9, 2.3, [-0.85, 0.85, -1.1, 0.95], [-1.2, 1.2, -1.6, 1.15]);
  block(turret, 2.3, 2.85, [-1.2, 1.2, -1.6, 1.15], [-0.7, 0.7, -0.95, 0.35]);
  pair(turretArmor, 1.98, 2.3, [0.98, 1.1, -1.05, 0.17], [1.28, 1.4, -1.4, 0.17]);
  pair(turretArmor, 1.98, 2.3, [0.98, 1.1, 0.24, 0.75], [1.28, 1.4, 0.24, 0.95]);
  pair(turretArmor, 2.36, 2.86, [1.26, 1.38, -1.4, -0.3], [0.8, 0.92, -0.85, -0.3]);
  pair(turretArmor, 2.36, 2.86, [1.26, 1.38, -0.23, 0.95], [0.8, 0.92, -0.23, 0.3]);
  block(turretArmor, 2.06, 2.62, [-0.95, 0.95, -1.64, -1.52], [-0.85, 0.85, -1.5, -1.38]);
  // What the crew would carry, on one side only
  block({ ...turretArmor, color: METAL }, 2.1, 2.48, [0.12, 0.82, -1.96, -1.54]);
  block(turretArmor, 2.92, 3.02, [-0.6, 0.6, -0.8, 0.15]);
  // Around the core, which only shows once they are gone. The mantlet of the gun fills the slit between them
  drum({ ...turretArmor, color: METAL }, 0, [-0.72, 2.26, 1.36], 1.44, 0.34, 20);
  block(turretArmor, 2.42, 2.92, [-0.62, 0.62, 1.6, 1.72], [-0.6, 0.6, 0.62, 0.74]);
  block(turretArmor, 1.82, 2.14, [-0.6, 0.6, 1.16, 1.28], [-0.62, 0.62, 1.62, 1.74]);
  pair(turretArmor, 1.95, 2.28, [0.72, 1.02, 0.98, 1.1], [0.74, 1.2, 1.26, 1.38]);
  pair(turretArmor, 2.32, 2.72, [0.74, 1.2, 1.26, 1.38], [0.72, 0.9, 0.66, 0.78]);

  // The core, as eight corners like the ones of the other enemies
  const { y, z } = CORE;
  const size = 0.43;
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      for (const sz of [1, -1]) {
        const x = [sx * size, y, z];
        const up = [0, y + sy * size, z];
        const ahead = [0, y, z + sz * size];
        const points = [x, up, ahead].map((point) => new Vector3(...point));
        face(new Vector3(0, y, z), points, Array(3).fill(ON_EDGE));
        finish({ color: GLOW, part: TURRET, glow: 1 }, [0, y, z]);
      }
    }
  }

  // A barrel between two rails, what holds them together, and a light in the muzzle
  pair(gun, 2.06, 2.44, [0.16, 0.42, 1.1, 2.7], [0.16, 0.36, 1.1, 2.6]);
  pair(gun, 2.13, 2.36, [0.14, 0.32, 2.7, 4.2], [0.14, 0.28, 2.6, 3.9]);
  pair({ ...gun, color: ARMOR, loss: WITH_ARMOR }, 2.02, 2.5, [0.46, 0.55, 1.5, 2.6], [0.4, 0.49, 1.5, 2.4]);
  drum({ ...gun, color: DARK }, 2, [0, 2.25, 1.6], 2.35, 0.11, 12);
  drum({ ...gun, color: GLOW, glow: 2 }, 2, [0, 2.25, 3.93], 0.04, 0.07, 12);
  for (const z of [2.08, 2.5]) {
    block({ ...gun, color: DARK }, 2.4, 2.5, [-0.4, 0.4, z, z + 0.16]);
    block({ ...gun, color: DARK }, 2, 2.1, [-0.4, 0.4, z, z + 0.16]);
  }
  for (const z of [3, 3.55]) {
    block({ ...gun, color: DARK }, 2.32, 2.4, [-0.28, 0.28, z, z + 0.1]);
    block({ ...gun, color: DARK }, 2.09, 2.17, [-0.28, 0.28, z, z + 0.1]);
  }

  // What falls off with the life it loses: two with each quarter
  block({ ...turret, loss: 0 }, 2.85, 4.1, [0.5, 0.56, -0.9, -0.84], [0.5, 0.53, -1.05, -1.02]);
  block({ ...turret, loss: 0 }, 2.85, 3.7, [-0.56, -0.5, -0.9, -0.84], [-0.53, -0.5, -1, -0.97]);
  pair({ ...metal, loss: 1 }, 1.75, 2, [1.0, 1.5, -2.1, -1.35], [1.05, 1.4, -2, -1.4]);
  pair({ ...turret, color: METAL, loss: 2 }, 2.34, 2.6, [1.42, 1.66, -0.5, 0.5], [1.4, 1.6, -0.45, 0.45]);
  block({ ...turret, color: METAL, loss: 3 }, 2.85, 3.2, [-0.3, 0.1, -0.75, -0.35], [-0.25, 0.05, -0.7, -0.4]);
  drum({ ...turret, color: METAL, loss: 3 }, 1, [0.33, 3, -0.22], 0.12, 0.24, 16);

  // The links of the tracks, all at the same place: their middle holds the side and how far along the loop they are
  for (const side of [-1.52, 1.52]) {
    for (let i = 0; i < LINKS; i++) {
      const link = { color: i % 2 ? DARK : METAL, part: TRACK };
      block(link, -0.07, 0.07, [-0.36, 0.36, -0.17, 0.17], [-0.36, 0.36, -0.14, 0.14], [side, 0, i / LINKS]);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("center", new Float32BufferAttribute(centers, 3));
  geometry.setAttribute("edges", new Float32BufferAttribute(edges, 4));
  // With whether it is painted as the last one
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 4));
  geometry.setAttribute("info", new Float32BufferAttribute(infos, 4));
  geometry.computeVertexNormals();
  return geometry;
}
