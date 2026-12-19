import {
  attribute,
  clamp,
  color,
  cos,
  distance,
  float,
  fract,
  hash,
  max,
  mix,
  normalize,
  positionGeometry,
  rotate,
  select,
  sin,
  smoothstep,
  uniform,
  uniformArray,
  uint,
  vec3,
} from "three/tsl";
import { MeshStandardNodeMaterial, type Node } from "three/webgpu";
import { AT_THE_END, CORE, GUN, LOOP, LOOP_LENGTH, TRACK, TURRET } from "./tankGeometry";

/** Where the gun tilts, along the turret. */
const HINGE_Z = 0.9;
/** How far pieces fly and how deep they fall, in meters. */
const THROW = 2.6;
const FALL = 2.2;
/** How far the core lights what is around it, in meters. */
const LIGHT_REACH = 1.5;

/** How the tank stands now. All that moves it is written here once per frame. */
export const pose = {
  /** Of the turret and the gun, in radians. */
  turn: uniform(0),
  tilt: uniform(0),
  /** How far the gun is back, how much higher the tank is than its tracks, and how far it has driven. In meters. */
  recoil: uniform(0),
  lift: uniform(0),
  driven: uniform(0),
  /** Of the core, 1 is normal, and of the gun before a shot, from 0 to 1. */
  light: uniform(0),
  charge: uniform(0),
  /** How hot a hit makes it, from 0 to 1. */
  heat: uniform(0),
  /** How far the pieces are gone that each event takes with it, from 0 to 1. See `AT_THE_END`. */
  gone: uniformArray<"float">([0, 0, 0, 0, 0, 0], "float"),
};

/** Every piece moves with its part of the tank, until something throws it away. */
export default function createTankMaterial() {
  const center = attribute<"vec3">("center", "vec3");
  const info = attribute<"vec4">("info", "vec4");
  const [part, loss, glow, seed] = [info.x, info.y, info.z, info.w];
  const isPart = (index: number) => part.equal(float(index));

  // Along the bottom of the loop, around its front end, back over the top and around its back end
  const { straight, radius, height } = LOOP;
  const along = fract(center.z.sub(pose.driven.div(LOOP_LENGTH))).mul(LOOP_LENGTH);
  const half = Math.PI * radius;
  const bend = (from: number) => clamp(along.sub(from).div(radius), 0, Math.PI);
  const angle = bend(straight).add(bend(2 * straight + half));
  const run = clamp(along, 0, straight).sub(clamp(along.sub(straight + half), 0, straight));
  const linkMiddle = vec3(
    center.x,
    cos(angle).mul(-radius).add(height),
    sin(angle).mul(radius).add(run).sub(straight / 2),
  );
  const link = rotate(positionGeometry, vec3(angle.negate(), 0, 0));

  const isLink = isPart(TRACK);
  const middle = select(isLink, linkMiddle, center);
  const corner = select(isLink, link, positionGeometry.sub(center));

  const gone = max(pose.gone.element(uint(loss)), pose.gone.element(uint(AT_THE_END))) as Node<"float">;
  const thrown = gone.oneMinus().pow(3).oneMinus();
  const random = vec3(hash(seed), hash(seed.add(100)), hash(seed.add(200))).sub(0.5);
  const size = smoothstep(0.55, 1, gone).oneMinus();
  const loose = rotate(corner.mul(size), random.mul(9).mul(thrown)).add(middle);

  const isGun = isPart(GUN);
  const hinge = vec3(0, CORE.y, HINGE_Z);
  const tilted = rotate(loose.sub(hinge).sub(vec3(0, 0, pose.recoil)), vec3(pose.tilt, 0, 0)).add(hinge);
  const aimed = rotate(select(isGun, tilted, loose), vec3(0, pose.turn, 0));
  const isTurret = isGun.or(isPart(TURRET));
  const placed = select(isTurret, aimed, loose).add(vec3(0, select(isLink, 0, pose.lift), 0));

  const away = normalize(vec3(placed.x, 0.5, placed.z).add(random));
  const fall = gone.pow(2).mul(FALL);
  const whole = placed.add(away.mul(thrown).mul(THROW)).sub(vec3(0, fall, 0));

  const isLamp = glow.greaterThan(0);
  const isCharge = glow.greaterThan(1.5);
  const lamp = select(isCharge, pose.charge.mul(1.8).add(pose.light.mul(0.12)), glow.mul(pose.light));
  // Lights the sides around the core
  const toCore = distance(positionGeometry, vec3(0, CORE.y, CORE.z));
  const lit = select(isTurret, smoothstep(0.3, LIGHT_REACH, toCore).oneMinus().pow(2), 0).mul(pose.light).mul(0.18);
  const hot = pose.gone.element(uint(AT_THE_END)).oneMinus().mul(thrown).mul(0.2);
  const shine = select(isLamp, lamp, lit).add(hot);

  // Flat, as the pieces turn and the normals don't
  const material = new MeshStandardNodeMaterial({ flatShading: true });
  material.positionNode = whole;
  // Darker close to the ground
  const shade = smoothstep(0, 1.7, whole.y).mul(0.5).add(0.5);
  material.colorNode = attribute<"vec3">("color", "vec3").mul(shade).toVarying();
  // Brighter than white for the bloom
  const red = color("#ff2a12").mul(shine).mul(4);
  material.emissiveNode = mix(red, color("#ffe9c4").mul(select(isLamp, 3, 0.35)), pose.heat).toVarying();
  return material;
}
