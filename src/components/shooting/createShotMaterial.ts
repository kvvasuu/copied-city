import type { InstancedBufferAttribute } from "three";
import {
  color,
  float,
  instancedDynamicBufferAttribute,
  max,
  min,
  mix,
  positionGeometry,
  select,
  vec3,
} from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { gameTime } from "../../gameClock";

interface ShotConfig {
  /** Where each shot starts, and when, in seconds of the game. */
  starts: InstancedBufferAttribute;
  /** The direction of each shot, and how far it gets. */
  ways: InstancedBufferAttribute;
  /** How big each shot is, as a multiple of the sizes below. */
  sizes?: InstancedBufferAttribute;
  /** In meters per second. */
  speed: number;
  /** In meters. */
  radius: number;
  length: number;
  /** From the start to where it shows up, in meters. */
  muzzleDistance: number;
  /** What it turns into where it hits. In meters and seconds. */
  burstRadius: number;
  burstTime: number;
  color: string;
  /** Brighter than white for the bloom. */
  brightness: number;
}

/** Flies each shot from its start along its way, all in the shader. For balls with a radius of 1. */
export default function createShotMaterial(config: ShotConfig) {
  const { speed, muzzleDistance } = config;
  const start = instancedDynamicBufferAttribute<"vec4">(config.starts, "vec4");
  const way = instancedDynamicBufferAttribute<"vec4">(config.ways, "vec4");
  const scale = config.sizes ? instancedDynamicBufferAttribute<"float">(config.sizes, "float") : float(1);
  const travelled = gameTime.sub(start.w).mul(speed);
  // 0 in the air, then up to 1 after the hit
  const burst = travelled
    .sub(way.w)
    .div(speed * config.burstTime)
    .clamp(0, 1)
    .toVarying();

  const along = way.xyz;
  const side = vec3(0, 1, 0).cross(along).normalize();
  const up = along.cross(side);
  const radius = mix(config.radius, config.burstRadius, burst.oneMinus().pow(3).oneMinus()).mul(scale);
  const size = select(burst.lessThan(1), radius, 0);

  // A shot comes out of the muzzle tip first, and its tail still flies up to the hit
  const tip = min(travelled, way.w);
  const tail = travelled.sub(scale.mul(config.length)).max(muzzleDistance).min(way.w);
  const halfLength = max(tip.sub(tail).div(2), size);
  const shape = positionGeometry.mul(vec3(size, size, halfLength));

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  material.positionNode = start.xyz
    .add(along.mul(tip.add(tail).div(2).add(shape.z)))
    .add(side.mul(shape.x))
    .add(up.mul(shape.y));
  material.colorNode = color(config.color).mul(config.brightness);
  material.opacityNode = burst.oneMinus();
  return material;
}
