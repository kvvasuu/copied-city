import { DoubleSide, type MeshStandardMaterial } from "three";
import {
  attribute,
  clamp,
  color,
  float,
  frontFacing,
  hash,
  max,
  mix,
  normalize,
  positionGeometry,
  rotate,
  select,
  sin,
  smoothstep,
  sqrt,
  step,
  vec3,
} from "three/tsl";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { COLLAPSE_TIME } from "../../../defeat/config";
import { gameTime } from "../../../gameClock";
import { createEventTime } from "../interactive/eventProgress";
import { bakedOcclusion } from "./bakedOcclusion";

/** What the tower breaks into. */
export const PIECES = 56;
/** Of the model in the game, and how high its middle is, in meters. */
export const SCALE = 2.6;
export const HEIGHT = 4.5;

/** All of these in units of the model. Its lowest and highest point, and where the pieces stop on the ground. */
const BOTTOM = -1.6;
const TOP = 2.15;
const GROUND = { low: -1.7, high: -1.5 };
const GRAVITY = 9.8 / SCALE;
/** Of the pieces, away from the tower and up. The lower ones fly farther. */
const SPEED = { min: 0.05, max: 1.9 };
const LIFT = { min: 0.2, max: 1.5 };
/** How far the pieces come apart before they fall, and how much they tremble then. */
const CRACK = 0.035;
const TREMBLE = 0.012;

/** How long the cracks open and glow before the tower falls, and how long it takes to cool down, in seconds. */
const CRACK_TIME = 1.1;
const COOL_TIME = 1.8;
/** From the fall of the lowest pieces to the highest, and at most how much later some are, in seconds. */
const RISE_TIME = 0.25;
const STRAY_TIME = 0.15;
/** The fastest a piece turns around each axis, in radians per second. */
const SPIN = 3;

/** Lets a tower that went through `shatter` fall apart, from the time in `userData.lostAt` of the mesh on. */
export default function createTowerMaterial({ color: base, aoMap, roughness }: MeshStandardMaterial) {
  const piece = attribute<"vec4">("piece", "vec4");
  const middle = piece.xyz;
  const random = (seed: number) => hash(piece.w.add(seed * PIECES));
  const height = middle.y.sub(BOTTOM).div(TOP - BOTTOM);
  const outwards = normalize(vec3(middle.x, 0, middle.z));

  const since = gameTime.sub(createEventTime("lostAt")).sub(COLLAPSE_TIME);
  const cracked = smoothstep(-CRACK_TIME, 0, since);
  const tremble = sin(gameTime.mul(70).add(random(0).mul(2 * Math.PI)))
    .mul(step(since, 0))
    .mul(TREMBLE);
  const gap = cracked.mul(tremble.add(CRACK));

  // Thrown, and still once it's on the ground
  const speed = outwards
    .mul(mix(SPEED.min, SPEED.max, random(1)))
    .mul(mix(1.3, 0.6, height))
    .add(vec3(0, mix(LIFT.min, LIFT.max, random(2)), 0));
  const drop = max(middle.y.sub(mix(GROUND.low, GROUND.high, random(3))), 0.01);
  const landing = speed.y.add(sqrt(speed.y.pow(2).add(drop.mul(2 * GRAVITY)))).div(GRAVITY);
  const delay = height.mul(RISE_TIME).add(random(4).mul(STRAY_TIME));
  const flown = clamp(since.sub(delay), 0, landing);
  const moved = speed.mul(flown).sub(vec3(0, flown.pow(2).mul(GRAVITY / 2), 0));
  const turn = vec3(random(5), random(6), random(7)).sub(0.5).mul(2 * SPIN).mul(flown);

  const material = new MeshStandardNodeMaterial({
    color: base,
    aoMap,
    roughness,
    flatShading: true,
    // The pieces are thin, and the tower glows on the inside
    side: DoubleSide,
    shadowSide: DoubleSide,
  });
  material.aoNode = bakedOcclusion;
  material.positionNode = middle
    .add(outwards.mul(gap))
    .add(moved)
    .add(rotate(positionGeometry.sub(middle), turn));
  const heat = cracked.mul(smoothstep(0, COOL_TIME, since).oneMinus());
  material.emissiveNode = color("#ff2a12").mul(heat).mul(select(frontFacing, float(0), float(6)));
  return material;
}
