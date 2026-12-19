import { BufferGeometry, Float32BufferAttribute } from "three";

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

/** From one corner to the opposite one. */
type Rect = [x0: number, x1: number, z0: number, z1: number];

interface Piece {
  color: Color;
  part: number;
  loss?: number;
  /** Shines red, from 0 to 1. */
  glow?: number;
}

/** A dark tank with light armor around a glowing core, made of blocks with sloped sides. Its front is at higher z. */
export default function createTankGeometry() {
  const positions: number[] = [];
  const centers: number[] = [];
  const colors: number[] = [];
  const infos: number[] = [];
  let pieces = 0;

  const add = (corners: number[], center: number[], { color, part, loss = AT_THE_END, glow = 0 }: Piece) => {
    positions.push(...corners);
    for (let i = 0; i < corners.length; i += 3) {
      centers.push(...center);
      colors.push(...color);
      infos.push(part, loss, glow, pieces);
    }
    pieces++;
  };

  /** A box between two heights, with one rectangle at its bottom and another one at its top. */
  const block = (piece: Piece, y0: number, y1: number, bottom: Rect, top: Rect = bottom) => {
    const corner = (x: number, y: number, z: number) => {
      const rect = y ? top : bottom;
      return [rect[x], y ? y1 : y0, rect[2 + z]];
    };
    const quad = (...[a, b, c, d]: number[][]) => [...a, ...b, ...c, ...a, ...c, ...d];
    const corners = [
      ...quad(corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)),
      ...quad(corner(1, 0, 0), corner(0, 0, 0), corner(0, 1, 0), corner(1, 1, 0)),
      ...quad(corner(1, 0, 1), corner(1, 0, 0), corner(1, 1, 0), corner(1, 1, 1)),
      ...quad(corner(0, 0, 0), corner(0, 0, 1), corner(0, 1, 1), corner(0, 1, 0)),
      ...quad(corner(0, 1, 1), corner(1, 1, 1), corner(1, 1, 0), corner(0, 1, 0)),
      ...quad(corner(0, 0, 0), corner(1, 0, 0), corner(1, 0, 1), corner(0, 0, 1)),
    ];
    const middle = (i: number) => (bottom[i] + bottom[i + 1] + top[i] + top[i + 1]) / 4;
    add(corners, [middle(0), (y0 + y1) / 2, middle(2)], piece);
  };

  /** The same on both sides. */
  const pair = (piece: Piece, y0: number, y1: number, bottom: Rect, top: Rect = bottom) => {
    block(piece, y0, y1, bottom, top);
    const mirror = ([x0, x1, z0, z1]: Rect): Rect => [-x1, -x0, z0, z1];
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
  block(metal, 1.72, 1.9, [-0.95, 0.95, -0.95, 0.95], [-0.85, 0.85, -0.85, 0.85]);
  // Wheels, and what carries them
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.86;
    pair(metal, 0.28, 0.68, [1.2, 1.82, z - 0.2, z + 0.2], [1.2, 1.82, z - 0.36, z + 0.36]);
    pair(metal, 0.68, 1.06, [1.2, 1.82, z - 0.36, z + 0.36], [1.2, 1.82, z - 0.2, z + 0.2]);
  }

  // Glacis, nose, skirts and back
  block(hullArmor, 1.3, 1.86, [-1.2, 1.2, 2.32, 2.44], [-0.95, 0.95, 1.3, 1.42]);
  pair(hullArmor, 0.55, 1.2, [0.08, 1.05, 2.22, 2.34], [0.08, 1.05, 2.5, 2.62]);
  for (const [from, to] of [
    [-2.35, -0.95],
    [-0.87, 0.6],
    [0.68, 2.2],
  ]) {
    pair(hullArmor, 0.72, 1.42, [2, 2.1, from, to], [1.86, 1.96, from + 0.06, to - 0.06]);
  }
  pair(hullArmor, 0.6, 1.5, [0.1, 1.6, -2.5, -2.38], [0.1, 1.45, -2.34, -2.22]);
  // Exhausts
  pair({ ...hull, glow: 0.5 }, 1.56, 1.66, [0.35, 0.95, -2.12, -2.02]);

  // The turret is widest in the middle
  block(turret, 1.9, 2.3, [-0.85, 0.85, -1.1, 0.95], [-1.2, 1.2, -1.6, 1.15]);
  block(turret, 2.3, 2.85, [-1.2, 1.2, -1.6, 1.15], [-0.7, 0.7, -0.95, 0.35]);
  pair(turretArmor, 1.98, 2.3, [0.98, 1.1, -1.05, 0.75], [1.28, 1.4, -1.4, 0.95]);
  pair(turretArmor, 2.36, 2.86, [1.26, 1.38, -1.4, 0.95], [0.8, 0.92, -0.85, 0.3]);
  block(turretArmor, 2.06, 2.62, [-0.95, 0.95, -1.64, -1.52], [-0.85, 0.85, -1.5, -1.38]);
  block(turretArmor, 2.92, 3.02, [-0.6, 0.6, -0.8, 0.15]);
  // Around the core, which only shows through a slit while they are there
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
        const side = sx * sy * sz > 0 ? [x, up, ahead] : [x, ahead, up];
        add(side.flat(), [0, y, z], { color: GLOW, part: TURRET, glow: 1 });
      }
    }
  }

  // Two rails with a light between them
  pair(gun, 2.06, 2.44, [0.16, 0.42, 1.1, 2.7], [0.16, 0.36, 1.1, 2.6]);
  pair(gun, 2.13, 2.36, [0.14, 0.32, 2.7, 4.2], [0.14, 0.28, 2.6, 3.9]);
  pair({ ...gun, color: ARMOR, loss: WITH_ARMOR }, 2.02, 2.5, [0.46, 0.55, 1.5, 2.6], [0.4, 0.49, 1.5, 2.4]);
  block({ ...gun, color: GLOW, glow: 2 }, 2.22, 2.28, [-0.12, 0.12, 1.5, 4]);

  // What falls off with the life it loses: two with each quarter
  block({ ...turret, loss: 0 }, 2.85, 4.1, [0.5, 0.56, -0.9, -0.84], [0.5, 0.53, -1.05, -1.02]);
  block({ ...turret, loss: 0 }, 2.85, 3.7, [-0.56, -0.5, -0.9, -0.84], [-0.53, -0.5, -1, -0.97]);
  pair({ ...metal, loss: 1 }, 1.75, 2, [1.0, 1.5, -2.1, -1.35], [1.05, 1.4, -2, -1.4]);
  pair({ ...turret, color: METAL, loss: 2 }, 2.34, 2.6, [1.42, 1.66, -0.5, 0.5], [1.4, 1.6, -0.45, 0.45]);
  block({ ...turret, color: METAL, loss: 3 }, 2.85, 3.2, [-0.3, 0.1, -0.75, -0.35], [-0.25, 0.05, -0.7, -0.4]);
  block({ ...turret, color: METAL, loss: 3 }, 3, 3.16, [0.2, 0.45, -0.4, 0], [0.22, 0.4, -0.35, -0.05]);

  // The links of the tracks, all at the same place: their middle holds the side and how far along the loop they are
  for (const side of [-1.52, 1.52]) {
    for (let i = 0; i < LINKS; i++) {
      const link = { color: i % 2 ? DARK : METAL, part: TRACK };
      block(link, -0.07, 0.07, [-0.36, 0.36, -0.17, 0.17], [-0.36, 0.36, -0.14, 0.14]);
      centers.splice(-36 * 3, 36 * 3, ...Array(36).fill([side, 0, i / LINKS]).flat());
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("center", new Float32BufferAttribute(centers, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("info", new Float32BufferAttribute(infos, 4));
  geometry.computeVertexNormals();
  return geometry;
}
