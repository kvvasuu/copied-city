import { useFrame } from "@react-three/fiber";
import { createQuery, Not, R, type TraitRecord } from "koota";
import { useRef } from "react";
import { BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, type Mesh, type Vector3Like } from "three";
import {
  color,
  distance,
  dot,
  float,
  hash,
  instancedDynamicBufferAttribute,
  max,
  min,
  mix,
  normalGeometry,
  positionGeometry,
  rotate,
  select,
  sin,
  smoothstep,
  step,
  uint,
  vec2,
  vec3,
  vertexIndex,
} from "three/tsl";
import { MeshStandardNodeMaterial, type Node } from "three/webgpu";
import { DESTROY_TIME } from "../../../combat/config";
import { Armored, Destroyed, HasModel, LastHit, LostPieces, Shards as ShardsTrait } from "../../../combat/traits";
import { Position } from "../../../ecs/traits";
import { EXPLODE_DISTANCE } from "../../../enemies/config";
import { gameTime } from "../../../gameClock";
import { useStatusStore } from "../../../stores/statusStore";
import { TOWER_POSITION } from "../../../tower/config";
import { world } from "../../../world";
import { NEVER, progressSince } from "./eventProgress";

/** Of the glowing core, as a part of the whole. */
const CORE_SCALE = 0.4;
/** From the middle to the pieces, in meters. */
const GAP = { rest: 0.03, armor: 0.09, hit: 0.09, charged: 0.12, lost: 0.5, burst: 0.9, blast: 2.6 };
/** How big the core gets as it blows up, as a multiple of the radius. */
const BLAST_SCALE = 3.9;
/** How far the pieces fall, in meters. */
const FALL = 1.1;
const HIT_TIME = 0.25;
/** How long a piece that a hit breaks off takes to fall and disappear. */
const LOSE_TIME = 0.7;
/** How long the pieces take to come together. */
const APPEAR_TIME = 0.6;
/** Up and down, in meters. */
const HOVER = 0.05;
/** From here on to the tower the pieces open and the core blinks faster, in meters. */
const CHARGE_DISTANCE = 9;
/** How long the same takes before a shot, in seconds, and how much the core grows. */
const AIM_TIME = 0.8;
const AIM_SCALE = 0.7;

/** The pieces, and the ones of the armor. */
const COLORS = { body: "#37342d", armor: "#b5ae98" };

/** Eight pieces, and as many smaller ones inside that make the core. */
const PIECES = 16;
const PIECE_VERTICES = 12;

/** What can be drawn at once, with what falls apart. */
const COUNT = 64;
/** Where the middle is, and when it shoots next, in seconds of the game. */
const places = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
/** The tilt and the heading, and 1 for armor. */
const turns = new InstancedBufferAttribute(new Float32Array(COUNT * 3), 3);
/** The radius, the length of the front and of the back, and the spin. All zeros draw nothing. */
const shapes = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
/** When it appeared, was hit and was destroyed, in seconds of the game, and whether it blows up. */
const events = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
/** When each two of the pieces fell off, in seconds of the game. */
const losses = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);

/** Every piece as the same eighth of an octahedron, with its inner corner in the middle. */
function createPieces() {
  const [o, x, y, z] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const piece = [x, y, z, o, y, x, o, z, y, o, x, z].flat();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(Array(PIECES).fill(piece).flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * The pieces come together as it shows up, and a hit pushes them away from the core for a moment. Some fall off with
 * the life it loses. Once it's destroyed the others fly apart and fall.
 */
function createMaterial() {
  const place = instancedDynamicBufferAttribute<"vec4">(places, "vec4");
  const turned = instancedDynamicBufferAttribute<"vec3">(turns, "vec3");
  const armor = turned.z;
  const shape = instancedDynamicBufferAttribute<"vec4">(shapes, "vec4");
  const event = instancedDynamicBufferAttribute<"vec4">(events, "vec4");
  const loss = instancedDynamicBufferAttribute<"vec4">(losses, "vec4");

  const piece = vertexIndex.div(uint(PIECE_VERTICES));
  const isCore = piece.greaterThanEqual(uint(PIECES / 2));
  const isBack = piece.bitAnd(4).notEqual(0);
  // One in front and the one across from it in the back fall off together
  const pair = piece.bitXor(piece.shiftRight(1).bitAnd(2)).bitAnd(3);
  const [first, second, third] = [0, 1, 2].map((i) => pair.equal(uint(i)));
  const lostAt = select(
    isCore,
    float(NEVER),
    select(first, loss.x, select(second, loss.y, select(third, loss.z, loss.w))),
  );

  const appeared = progressSince(event.x, APPEAR_TIME);
  const scattered = appeared.oneMinus().pow(3);
  const hit = progressSince(event.y, HIT_TIME).oneMinus().pow(2);
  const destroyed = progressSince(event.z, DESTROY_TIME);
  const burst = destroyed.oneMinus().pow(3).oneMinus();
  const lost = progressSince(lostAt, LOSE_TIME);
  const thrown = lost.oneMinus().pow(3).oneMinus();
  const flash = smoothstep(0, 0.1, destroyed).mul(smoothstep(0.1, 0.45, destroyed).oneMinus());
  const blast = flash.mul(event.w);
  const toTower = distance(place.xz, vec2(TOWER_POSITION[0], TOWER_POSITION[2]));
  const toShot = place.w.sub(gameTime);
  const aimed = select(toShot.greaterThan(0), toShot.div(AIM_TIME).oneMinus().max(0), 0);
  const charged = max(smoothstep(EXPLODE_DISTANCE, CHARGE_DISTANCE, toTower).oneMinus(), aimed);

  const gap = hit
    .mul(GAP.hit)
    .add(charged.mul(GAP.charged))
    .add(scattered.mul(GAP.burst))
    .add(thrown.mul(GAP.lost))
    .add(burst.mul(mix(GAP.burst, GAP.blast, event.w)))
    .add(armor.mul(GAP.armor))
    .add(GAP.rest);
  const pieceScale = smoothstep(0.4, 1, max(destroyed, lost)).oneMinus().mul(smoothstep(0, 0.6, appeared));
  const coreScale = smoothstep(0.1, 0.5, destroyed)
    .oneMinus()
    .mul(smoothstep(0.4, 1, appeared))
    .mul(hit.mul(0.3).add(flash).add(aimed.mul(AIM_SCALE)).add(1))
    .mul(armor.oneMinus())
    .mul(CORE_SCALE);

  /** Turns a vector of the first piece into the one of each. */
  const turn = (vector: Node<"vec3">) =>
    rotate(
      select(isBack, vector.mul(vec3(1, -1, -1)), vector),
      vec3(
        0,
        piece
          .bitAnd(3)
          .toFloat()
          .mul(Math.PI / 2),
        0,
      ),
    );
  const size = vec3(shape.x, select(isBack, shape.z, shape.y), shape.x);
  const corner = positionGeometry.mul(size);
  const coreCorner = mix(corner.mul(coreScale), positionGeometry.mul(flash.mul(shape.x).mul(BLAST_SCALE)), event.w);
  const tumble = vec3(2, 1.3, 0.8).mul(burst.add(scattered).add(thrown).mul(hash(piece).add(0.6)));
  const outwards = turn(vec3(1, 1, 1).normalize());
  const whole = select(
    isCore,
    turn(coreCorner),
    turn(rotate(corner.mul(pieceScale), tumble)).add(outwards.mul(gap)),
  );

  // What has fallen off doesn't go around the core any more
  const spin = min(gameTime, lostAt).mul(shape.w);
  const ahead = rotate(rotate(whole, vec3(turned.x, spin, 0)), vec3(0, turned.y, 0));
  const fall = select(isCore, float(0), max(destroyed, lost).pow(2).mul(-FALL));
  const hover = sin(gameTime.mul(1.5)).mul(HOVER);

  // The core lights the sides turned to it
  const lit = step(dot(normalGeometry, vec3(1)), 0).toVarying();
  const falloff = smoothstep(0.1, 0.6, positionGeometry.toVarying().length()).oneMinus();
  const pulse = mix(sin(gameTime.mul(3)).mul(0.15).add(0.85), sin(gameTime.mul(26)).mul(0.6).add(1.2), charged);
  const brightness = pulse.mul(flash.mul(2).add(hit).add(1)).toVarying();
  const glow = max(lit.mul(falloff), select(isCore, 1, 0).toVarying()).mul(brightness);
  const heat = max(hit.mul(0.6), blast).toVarying();

  // Flat, as the pieces turn and the normals don't
  const material = new MeshStandardNodeMaterial({ flatShading: true });
  material.colorNode = mix(color(COLORS.body), color(COLORS.armor), armor.toVarying());
  material.positionNode = ahead.add(place.xyz).add(vec3(0, fall.add(hover), 0));
  // Brighter than white for the bloom
  material.emissiveNode = mix(color("#ff2a12").mul(glow).mul(4), color("#ffe9c4").mul(heat.add(1)), heat);
  return material;
}

const geometry = createPieces();
const material = createMaterial();

const wholeOnes = createQuery(R(Position, ShardsTrait, LastHit, LostPieces), Not(Destroyed), Not(HasModel));
const armoredOnes = createQuery(R(Position, ShardsTrait, Armored), Not(Destroyed), Not(HasModel));
const brokenOnes = createQuery(R(Position, ShardsTrait, LastHit, LostPieces, Destroyed), Not(HasModel));
const neverHit = { time: -NEVER };
const nothingLost = { at: [NEVER, NEVER, NEVER, NEVER] };
const notDestroyed = { start: NEVER, blast: 0 };
let count = 0;

function write(
  { x, y, z }: Vector3Like,
  shards: TraitRecord<typeof ShardsTrait>,
  hit: TraitRecord<typeof LastHit>,
  lost: TraitRecord<typeof LostPieces>,
  destroyed = notDestroyed,
  shape = shards.shape,
  isArmor = shards.isArmor,
  appearedAt = shards.appearedAt,
) {
  if (count === COUNT) return;
  const { height, heading, tilt, firesAt } = shards;
  places.setXYZW(count, x, y + height, z, firesAt);
  turns.setXYZ(count, tilt, heading, isArmor ? 1 : 0);
  shapes.setXYZW(count, shape.radius, shape.front, shape.back, shape.spin);
  events.setXYZW(count, appearedAt, hit.time, destroyed.start, destroyed.blast);
  losses.set(lost.at, count * 4);
  count++;
}

/** The armor around something that `write` draws too. */
const writeArmor = (
  position: Vector3Like,
  shards: TraitRecord<typeof ShardsTrait>,
  { shape, closedAt }: TraitRecord<typeof Armored>,
) => write(position, shards, neverHit, nothingLost, notDestroyed, shape, true, closedAt);

/** Draws everything with the `Shards` trait at once, except what has a model. */
export default function Shards() {
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (!mesh.current) return;
    count = 0;
    world.query(wholeOnes).each(write);
    world.query(armoredOnes).each(writeArmor);
    world.query(brokenOnes).each(write);

    // Also drawn behind the loading screen, so that nothing compiles when the first one shows up
    mesh.current.visible = count > 0 || !useStatusStore.getState().sceneRendered;
    if (count === 0) return;
    shapes.array.fill(0, count * 4);
    places.needsUpdate = true;
    turns.needsUpdate = true;
    shapes.needsUpdate = true;
    events.needsUpdate = true;
    losses.needsUpdate = true;
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      // Always the same, as three makes the mesh ready again when it changes between one and more
      count={COUNT}
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}
