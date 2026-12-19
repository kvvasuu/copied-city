import { useFrame } from "@react-three/fiber";
import { createQuery, Not, R, type TraitRecord } from "koota";
import { useRef } from "react";
import { CylinderGeometry, InstancedBufferAttribute, type Mesh, type Vector3Like } from "three";
import { color, instancedDynamicBufferAttribute, positionGeometry, select, smoothstep, vec3 } from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { HasModel, Shards } from "../../../combat/traits";
import { Position } from "../../../ecs/traits";
import { FALL_TIME } from "../../../enemies/config";
import { Landing } from "../../../enemies/traits";
import { gameTime } from "../../../gameClock";
import { world } from "../../../world";
import { RED } from "../../world-ui/theme";
import { NEVER } from "./eventProgress";

/** In meters. Far over the buildings. */
const HEIGHT = 60;
/** Of the line that shows where something will land, and of the trail behind it. */
const LINE_RADIUS = 0.05;
const TRAIL_RADIUS = 0.28;
const TRAIL_LENGTH = 14;
/** How long it takes to appear, and to disappear after the landing, in seconds. */
const APPEAR_TIME = 0.15;
const FADE_TIME = 0.9;

/** What can land at once. */
const COUNT = 24;
/** The place on the ground, as x and z, when something lands there, in seconds of the game, and how high it is now. */
const landings = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);

/** The lower half of its rows goes from the ground to what falls, and the upper half from there to the sky. */
const geometry = new CylinderGeometry(1, 1, 1, 8, 32, true).translate(0, 0.5, 0);

/** Opaque and thinner as it fades, as light can't be seen on the white sky. */
function createBeamMaterial() {
  const landing = instancedDynamicBufferAttribute<"vec4">(landings, "vec4");
  const landed = gameTime.sub(landing.z);
  const bottom = landing.w;

  const { x, y, z } = positionGeometry;
  const isLower = y.lessThan(0.5);
  // With more rows next to what falls
  const above = y.mul(2).sub(1).max(0).pow(2).mul(HEIGHT);
  const trail = select(isLower, 0, above.div(TRAIL_LENGTH).oneMinus().max(0).pow(1.5));
  const shown = smoothstep(-FALL_TIME, APPEAR_TIME - FALL_TIME, landed).mul(
    smoothstep(0, FADE_TIME, landed).oneMinus(),
  );
  const radius = trail.mul(TRAIL_RADIUS).add(LINE_RADIUS).mul(shown);

  const material = new MeshBasicNodeMaterial({ fog: false });
  material.positionNode = vec3(
    x.mul(radius).add(landing.x),
    select(isLower, bottom.mul(y).mul(2), bottom.add(above)),
    z.mul(radius).add(landing.y),
  );
  // Any brighter, and tone mapping would turn it orange
  material.colorNode = color(RED).mul(0.25);
  return material;
}

const material = createBeamMaterial();

const query = createQuery(R(Position, Landing, Shards), Not(HasModel));
let count = 0;

function write({ x, y, z }: Vector3Like, { at }: TraitRecord<typeof Landing>, { height }: TraitRecord<typeof Shards>) {
  if (count < COUNT) landings.setXYZW(count++, x, z, at, y + height);
}

/**
 * A red line from the sky to the place of each enemy that comes, so that the player sees it from everywhere. The boss
 * has its own camera.
 */
export default function LandingBeams() {
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (!mesh.current) return;
    count = 0;
    world.query(query).each(write);
    mesh.current.visible = count > 0;
    if (count === 0) return;
    for (let i = count; i < COUNT; i++) landings.setZ(i, -NEVER);
    landings.needsUpdate = true;
  });

  return (
    <mesh ref={mesh} geometry={geometry} material={material} count={COUNT} visible={false} frustumCulled={false} />
  );
}
