import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import {
  clamp,
  color,
  Fn,
  hash,
  If,
  instancedArray,
  instanceIndex,
  int,
  ivec2,
  length,
  mix,
  normalize,
  positionGeometry,
  rotate,
  round,
  select,
  smoothstep,
  step,
  textureLoad,
  uint,
  uniform,
  vec3,
  vec4,
} from "three/tsl";
import { MeshStandardNodeMaterial, type Node } from "three/webgpu";
import {
  BOUNCE,
  DUST,
  GRAVITY,
  KICK,
  KICK_REACH,
  MAX_PIECES,
  PIECE_SIZE,
  REST_SPEED,
  SETTLE,
  SHRINKING,
  SLIDE,
  STEP,
} from "../../../debris/config";
import { gameTime } from "../../../gameClock";
import { CELL_SIZE, CELLS, EXTENT, heightMap } from "./heightMap";

const COLORS = { dark: "#37342d", light: "#b5ae98", hot: "#ff2a12" };
/** The slowest and the fastest that the hot ones glow at, in meters per second. */
const HOT_SPEED = { min: 5, max: 10 };
/** How long they stay hot after they flew off, in seconds. A dash can't make the old ones glow. */
const COOL_TIME = 1;
/** How low the flat side of a piece is, as a part of its size. */
const BOTTOM = -0.35;

/** Where each piece is, and its size in meters. With 1 more it's a light one, and with 0 it isn't there. */
const places = instancedArray(MAX_PIECES, "vec4");
/** The velocity of each piece, and how far it has turned in radians. */
const motions = instancedArray(MAX_PIECES, "vec4");
/** When each piece flew off, in seconds of the game. */
const births = instancedArray(MAX_PIECES, "float");

export const uniforms = {
  delta: uniform(0),
  player: uniform(new Vector3()),
  /** The velocity of the player, zero without a dash. */
  dash: uniform(new Vector3()),
  /** The oldest piece, which is the first to go. */
  oldest: uniform(0, "uint"),
  // The burst that `throwPieces` adds
  amount: uniform(0, "uint"),
  seed: uniform(0, "uint"),
  origin: uniform(new Vector3()),
  spread: uniform(new Vector3()),
  velocity: uniform(new Vector3()),
  speed: uniform(0),
  reach: uniform(0),
  push: uniform(0),
  light: uniform(0),
};

/** From 0 for the oldest piece, up to the newest. */
const age = instanceIndex.add(MAX_PIECES).sub(uniforms.oldest).mod(MAX_PIECES);

/** From 0 to 1, always the same for a piece. */
const own = (seed: number) => hash(instanceIndex.add(seed * MAX_PIECES));
const flatness = mix(0.35, 1, own(1));
const narrowness = mix(0.5, 1, own(2));

const heightAt = (x: Node<"float">, z: Node<"float">) => {
  const toCell = (value: Node<"float">) => int(clamp(value.add(EXTENT).div(CELL_SIZE), 0, CELLS - 1));
  return textureLoad(heightMap, ivec2(toCell(x), toCell(z))).x;
};

export const clearPieces = Fn(() => {
  places.element(instanceIndex).assign(vec4(0));
})()
  .compute(MAX_PIECES)
  .setName("Debris");

/** Puts the pieces of a burst in place of the oldest ones, and pushes away the others around it. */
export const throwPieces = Fn(() => {
  const { amount, seed, origin, spread, velocity, speed, reach, push, light } = uniforms;
  const place = places.element(instanceIndex);
  const motion = motions.element(instanceIndex);
  const random = (index: number) => hash(instanceIndex.add(seed.mul(7919)).add(uint(index * 104729)));

  If(age.lessThan(amount), () => {
    const angle = random(0).mul(2 * Math.PI);
    const up = mix(-0.3, 1, random(1)).toVar();
    const flat = up.mul(up).oneMinus().max(0).sqrt();
    const direction = vec3(angle.cos().mul(flat), up, angle.sin().mul(flat));
    const offset = vec3(random(2), random(3), random(4)).mul(2).sub(1).mul(spread);
    const size = mix(PIECE_SIZE.min, PIECE_SIZE.max, random(5).pow(2));
    const thrown = direction.mul(speed).mul(mix(0.25, 1, random(6)));
    place.assign(vec4(origin.add(offset), size.add(light)));
    motion.assign(vec4(thrown.add(velocity.mul(mix(0.4, 1.2, random(7)))), random(8).mul(2 * Math.PI)));
    births.element(instanceIndex).assign(gameTime);
  }).Else(() => {
    // From a bit below, so that they fly up
    const away = place.xyz.sub(origin).add(vec3(0, 0.6, 0)).toVar();
    const strength = smoothstep(0, reach, length(away)).oneMinus().mul(mix(0.5, 1, random(9)));
    motion.xyz.addAssign(normalize(away).mul(strength).mul(push));
  });
})()
  .compute(MAX_PIECES)
  .setName("Debris");

/** Lets the pieces fall, bounce off the city and lie there, until a dash or a burst moves them again. */
export const movePieces = Fn(() => {
  const { delta, player, dash } = uniforms;
  const place = places.element(instanceIndex);
  const motion = motions.element(instanceIndex);

  If(place.w.greaterThan(0), () => {
    const at = place.xyz.toVar();
    const velocity = motion.xyz.toVar();
    const lightness = mix(0.3, 1, own(3)).toVar();

    // Ahead of the pod and to its sides, but not faster than it
    const fromPlayer = at.sub(player).xz.toVar();
    const distance = length(fromPlayer).toVar();
    const dashSpeed = length(dash.xz).toVar();
    const kick = distance.div(KICK_REACH).oneMinus().max(0).mul(step(length(velocity), dashSpeed)).mul(lightness);
    const aside = fromPlayer.div(distance.max(0.01)).mul(0.6).toVar();
    const push = vec3(aside.x, 0.35, aside.y).mul(dashSpeed).add(dash.mul(0.5));
    velocity.addAssign(push.mul(kick).mul(KICK).mul(delta));

    const turned = motion.w.add(length(velocity).mul(delta).mul(lightness).mul(4)).toVar();
    velocity.y.subAssign(delta.mul(GRAVITY));
    const next = at.add(velocity.mul(delta)).toVar();
    const ground = heightAt(next.x, next.z).toVar();
    const lying = ground.sub(place.w.fract().mul(flatness).mul(BOTTOM)).toVar();

    If(next.y.lessThan(lying), () => {
      If(ground.sub(at.y).greaterThan(STEP), () => {
        // Off a wall, along one axis or the other
        const blockedX = step(at.y.add(STEP), heightAt(next.x, at.z)).toVar();
        const blockedZ = step(at.y.add(STEP), heightAt(at.x, next.z)).toVar();
        next.x.assign(mix(next.x, at.x, blockedX));
        next.z.assign(mix(next.z, at.z, blockedZ));
        velocity.x.mulAssign(mix(1, -BOUNCE, blockedX));
        velocity.z.mulAssign(mix(1, -BOUNCE, blockedZ));
      }).Else(() => {
        const slope = (x: number, z: number) =>
          heightAt(next.x.sub(x), next.z.sub(z))
            .sub(heightAt(next.x.add(x), next.z.add(z)))
            .clamp(-CELL_SIZE, CELL_SIZE);
        const normal = normalize(vec3(slope(CELL_SIZE, 0), 2 * CELL_SIZE, slope(0, CELL_SIZE))).toVar();
        const into = normal.mul(velocity.dot(normal).min(0)).toVar();
        velocity.assign(velocity.sub(into).mul(SLIDE).sub(into.mul(BOUNCE)));
        velocity.mulAssign(step(REST_SPEED, length(velocity)));
        next.y.assign(lying);
        // The flat side is down after each half of a turn
        turned.assign(mix(turned, round(turned.div(Math.PI)).mul(Math.PI), delta.mul(SETTLE).min(1)));
      });
    });

    place.assign(vec4(next, place.w));
    motion.assign(vec4(velocity, turned));
  });
})()
  .compute(MAX_PIECES)
  .setName("Debris");

/** A sharp piece with four sides. */
export function createPiece() {
  const [a, b, c, d] = [
    [0.9, BOTTOM, 0],
    [-0.5, BOTTOM, 0.7],
    [-0.6, BOTTOM, -0.5],
    [-0.1, 0.6, 0.1],
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([a, b, c, a, d, b, b, d, c, c, d, a].flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createPieceMaterial() {
  const place = places.toAttribute();
  const motion = motions.toAttribute();
  const light = step(1, place.w);
  const since = gameTime.sub(births.toAttribute());

  const size = place.w.sub(light).mul(smoothstep(0, SHRINKING * MAX_PIECES, age.toFloat()));
  const eitherWay = (seed: number) => select(own(seed).greaterThan(0.5), 1, -1);
  // The same angle around x and z, so that every half of a turn ends flat
  const turn = vec3(
    motion.w.mul(eitherWay(4)),
    motion.w.mul(0.3).add(own(5).mul(2 * Math.PI)),
    motion.w.mul(eitherWay(6)),
  );

  // Flat, as the pieces turn and the normals don't
  const material = new MeshStandardNodeMaterial({ flatShading: true });
  material.positionNode = rotate(positionGeometry.mul(vec3(1, flatness, narrowness)).mul(size), turn).add(place.xyz);
  const shade = mix(0.75, 1.15, own(7));
  const dust = smoothstep(DUST.start, DUST.end, since).mul(DUST.amount);
  const clean = mix(color(COLORS.dark), color(COLORS.light), light);
  material.colorNode = mix(clean, color(DUST.color), dust).mul(shade).toVarying();
  // What just flew off an enemy
  const heat = smoothstep(HOT_SPEED.min, HOT_SPEED.max, length(motion.xyz))
    .mul(smoothstep(0, COOL_TIME, since).oneMinus())
    .mul(light.oneMinus());
  material.emissiveNode = color(COLORS.hot).mul(heat).mul(3).toVarying();
  return material;
}
