import {
  attribute,
  clamp,
  color,
  cos,
  distance,
  float,
  fract,
  hash,
  length,
  max,
  min,
  mix,
  mx_noise_float,
  normalize,
  positionGeometry,
  rotate,
  select,
  sin,
  smoothstep,
  uniform,
  uniformArray,
  uint,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { MeshStandardNodeMaterial, type Node } from "three/webgpu";
import { AT_THE_END, CORE, GUN, LOOP, LOOP_LENGTH, TRACK, TURRET, WITH_ARMOR } from "./tankGeometry";

/** Where the gun tilts, along the turret. */
const HINGE_Z = 0.9;
/** How far pieces fly and how deep they fall, in meters. */
const THROW = 2.6;
const FALL = 2.2;
/** How far the core lights what is around it, in meters. */
const LIGHT_REACH = 1.5;

/** Metal without paint, where it is rubbed off or a bolt is. Darker than the armor and lighter than the rest. */
const BARE = vec3(0.16, 0.15, 0.125);
const STRIPE = vec3(0.06, 0.054, 0.043);
/** Where the stripes are on the armor of one side, along a slanted line. In meters. */
const STRIPES = [
  [0.1, 0.42],
  [0.5, 0.58],
];
/** How big the bolts are, how far from the edges, and from which size on a side has them. In meters. */
const BOLT = { radius: 0.024, inset: 0.085, minSize: 0.36 };

/** The color with its stains, stripes and bolts, and the roughness. */
function createSurface(seed: Node<"float">, glow: Node<"float">, shade: Node<"float">) {
  const paint = attribute<"vec4">("color", "vec4");
  const edges = attribute<"vec4">("edges", "vec4");
  const isPainted = paint.w;

  // All in one, as there is only room for so much from the corners. No two pieces have the same tone and stains
  const corner = vec4(hash(seed.add(300)).mul(0.3).add(0.82), seed.mul(1.7), glow, shade).toVarying();
  const tone = corner.x;
  const place = positionGeometry.add(corner.y);
  const grain = mx_noise_float(place.mul(9));
  // These run down
  const stain = mx_noise_float(place.mul(vec3(5, 0.9, 5)));

  const inwards = vec2(min(edges.x, edges.z), min(edges.y, edges.w));
  const toEdge = min(inwards.x, inwards.y);
  const rubbed = smoothstep(0, clamp(grain.add(0.3), 0.1, 1).mul(0.06), toEdge)
    .oneMinus()
    .mul(smoothstep(-0.3, 0.2, grain.add(stain)));

  const size = min(edges.x.add(edges.z), edges.y.add(edges.w));
  const bolt = smoothstep(BOLT.radius * 0.8, BOLT.radius * 1.2, length(inwards.sub(BOLT.inset)))
    .oneMinus()
    .mul(select(size.greaterThan(BOLT.minSize), isPainted, 0));

  const slanted = positionGeometry.z.add(positionGeometry.y.mul(0.5));
  const stripes = STRIPES.map(([from, to]) => smoothstep(0, 0.012, min(slanted.sub(from), float(to).sub(slanted))))
    .reduce((all, stripe) => all.add(stripe))
    .mul(smoothstep(0.1, 0.35, grain).oneMinus())
    .mul(select(positionGeometry.x.greaterThan(0), isPainted, 0));

  const dirt = smoothstep(0, 0.12, toEdge).oneMinus().mul(0.18).add(smoothstep(0, 0.5, stain).mul(0.35));
  const coat = mix(paint.xyz.mul(tone), STRIPE, stripes.mul(0.85)).mul(dirt.oneMinus());
  const surface = mix(coat, BARE, max(rubbed, bolt)).mul(corner.w);
  return { colorNode: select(corner.z.greaterThan(0), vec3(0), surface), roughnessNode: mix(0.85, 0.5, rubbed) };
}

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
  const lamp = select(isCharge, pose.charge.mul(1.8), glow.mul(pose.light));
  // Once the armor is gone, the core lights the turret around it
  const toCore = distance(positionGeometry, vec3(0, CORE.y, CORE.z));
  const nearCore = smoothstep(0.3, LIGHT_REACH, toCore).oneMinus().pow(2);
  const staysOn = isPart(TURRET).and(loss.notEqual(WITH_ARMOR));
  const open = pose.gone.element(uint(WITH_ARMOR));
  const lit = select(staysOn, nearCore, 0).mul(open).mul(pose.light).mul(0.18);
  const hot = pose.gone.element(uint(AT_THE_END)).oneMinus().mul(thrown).mul(0.2);
  const shine = select(isLamp, lamp, lit).add(hot);

  // Flat, as the pieces turn and the normals don't
  const material = new MeshStandardNodeMaterial({ flatShading: true });
  material.positionNode = whole;
  // Darker close to the ground
  const shade = smoothstep(0, 1.7, whole.y).mul(0.5).add(0.5);
  Object.assign(material, createSurface(seed, glow, shade));
  // Brighter than white for the bloom
  const red = color("#ff2a12").mul(shine).mul(4);
  material.emissiveNode = mix(red, color("#ffe9c4").mul(select(isLamp, 3, 0.35)), pose.heat).toVarying();
  return material;
}
