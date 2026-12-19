import { degreesToRadians } from "math";
import { CubicBezierCurve3, Vector3 } from "three";
import { TOWER_POSITION } from "../tower/config";
import { CIRCLE_RADIUS, LANDING_PLACE } from "./config";

const [towerX, , towerZ] = TOWER_POSITION;

/** Where the way gets onto the circle, in radians around the tower from the z axis to the x axis. */
export const JOIN_SIDE = degreesToRadians(-40);

const x = Math.sin(JOIN_SIDE);
const z = Math.cos(JOIN_SIDE);
const landing = new Vector3(...LANDING_PLACE);
const join = new Vector3(towerX + x * CIRCLE_RADIUS, 0, towerZ + z * CIRCLE_RADIUS);

/** From the landing place onto the circle around the tower, with nothing in the way. It goes on along the circle. */
export const way = new CubicBezierCurve3(
  landing,
  landing.clone().add({ x: -14, y: 0, z: 1.4 }),
  join.clone().add({ x: 12 * z, y: 0, z: -12 * x }),
  join,
);
/** In meters. */
export const WAY_LENGTH = way.getLength();
/** Where it looks as it lands, in radians from the z axis to the x axis. */
export const LANDING_HEADING = Math.atan2(-14, 1.4);
