import type { Entity } from "koota";
import { useTrait } from "koota/react";
import { useState } from "react";
import { AdditiveBlending, CylinderGeometry, DoubleSide } from "three";
import {
  clamp,
  color,
  cos,
  float,
  instanceIndex,
  mix,
  modelPosition,
  positionGeometry,
  pow,
  select,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { Position } from "../../../ecs/traits";
import { gameTime } from "../../../gameClock";
import { DROP_FADE_TIME, DROP_TIME } from "../../../items/config";
import { Expires, PickedUp } from "../../../items/traits";
import { characterStatus } from "../../../player/characterStatus";
import { createEventProgress, NEVER } from "./eventProgress";

/** Of the whole item. The sizes below are in meters before it. */
const SCALE = 0.7;
const RINGS_RADIUS = 0.18;
const HOLOGRAM_RADIUS = 0.14;
const HEIGHT = 0.6;
const MIDDLE = 0.45;
const BALL_RADIUS = 0.14;
const BALL_MIDDLE = vec3(0, 0.16, 0);
/** How high the ball flies over the straight way to the player, in meters. */
const ARC = 0.4;
/** It falls from this high and grows on the way. In meters and seconds. */
const FALL_HEIGHT = 1.1;
const FALL_TIME = 0.4;

/** The rings, the hologram in them and the ball, each an instance of one open cylinder. */
const COUNT = 3;
const geometry = new CylinderGeometry(1, 1, 1, 32, 12, true);

/** Rings that scroll up around the hologram. */
function createRings() {
  const { y } = uv();
  const wave = sin(
    y
      .mul(5)
      .sub(gameTime.mul(0.8))
      .mul(Math.PI * 2),
  )
    .mul(0.5)
    .add(0.5);
  const pulse = sin(gameTime.mul(1.8)).mul(0.1).add(0.9);

  return {
    color: mix(color("#ff6600"), color("#ffcc44"), y).mul(2.5),
    opacity: wave.pow(5).mul(pow(y.oneMinus(), 1.5)).mul(pulse).mul(0.6),
  };
}

function createHologram() {
  const { y } = uv();
  const fade = pow(y.oneMinus(), 1.8);
  const topFade = smoothstep(0.82, 1, y).oneMinus();
  const bottomFade = smoothstep(0, 0.28, y);
  const lowerGlow = smoothstep(0, 0.9, y.oneMinus());
  const scanlines = sin(y.mul(42).sub(gameTime.mul(3.4)))
    .mul(0.18)
    .add(0.82);
  const pulse = sin(gameTime.mul(2)).mul(0.12).add(0.88);

  return {
    // Brighter than white for the bloom
    color: color("#ff8a1f").mul(lowerGlow.mul(0.55).add(0.85)).mul(topFade.mul(0.3).add(0.7)).mul(3.5),
    opacity: clamp(fade.mul(scanlines).mul(pulse).add(lowerGlow.mul(0.28)).mul(topFade).mul(bottomFade), 0, 0.95),
  };
}

/**
 * Once it's picked up, the hologram sinks into the ball, which shrinks on its way to the player. One that waits for too
 * long shrinks where it is.
 */
function createDropMaterial() {
  const isRings = instanceIndex.equal(0);
  const isBall = instanceIndex.equal(COUNT - 1);
  const progress = createEventProgress("pickedUpAt", DROP_TIME);
  const fallen = createEventProgress("appearedAt", FALL_TIME);
  const faded = createEventProgress("fadesAt", DROP_FADE_TIME);
  const size = fallen.mul(faded.pow(2).oneMinus()).mul(SCALE);

  const { x, y, z } = positionGeometry;
  const radius = select(isRings, RINGS_RADIUS, HOLOGRAM_RADIUS);
  const cylinder = vec3(x.mul(radius), y.mul(HEIGHT).add(MIDDLE), z.mul(radius));
  // The cylinder bent into a sphere
  const latitude = y.mul(Math.PI);
  const sphere = vec3(x.mul(cos(latitude)), sin(latitude), z.mul(cos(latitude))).mul(BALL_RADIUS);

  const sunk = mix(cylinder, BALL_MIDDLE, smoothstep(0, 0.5, progress));
  const ball = sphere.mul(progress.oneMinus()).add(BALL_MIDDLE);
  const toPlayer = uniform(characterStatus.renderPosition).sub(modelPosition).mul(progress.pow(2));
  const arc = vec3(0, sin(progress.mul(Math.PI)).mul(ARC), 0);
  const above = vec3(0, fallen.pow(2).oneMinus().mul(FALL_HEIGHT), 0);

  const rings = createRings();
  const hologram = createHologram();

  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    forceSinglePass: true,
  });
  material.positionNode = select(isBall, ball, sunk).mul(size).add(above).add(toPlayer).add(arc);
  material.colorNode = select(isBall, color("#ffff00").mul(2), select(isRings, rings.color, hologram.color));
  material.opacityNode = select(
    isBall,
    mix(float(0.35), 1, progress),
    select(isRings, rings.opacity, hologram.opacity),
  );
  return material;
}

const material = createDropMaterial();

/** Compiles while the game loads, so that the first drop doesn't stop it for a moment. */
export function DropPreload() {
  return <mesh geometry={geometry} material={material} count={COUNT} renderOrder={1} visible={false} />;
}

/** A small item that looks like the ones in NieR:Automata. */
export default function Drop({ entity }: { entity: Entity }) {
  const pickedUp = useTrait(entity, PickedUp);
  const expires = useTrait(entity, Expires);
  const [appearedAt] = useState(() => gameTime.value);

  return (
    <mesh
      geometry={geometry}
      material={material}
      count={COUNT}
      position={entity.get(Position)}
      renderOrder={1}
      userData-appearedAt={appearedAt}
      userData-pickedUpAt={pickedUp?.start ?? NEVER}
      userData-fadesAt={expires && !pickedUp ? expires.at - DROP_FADE_TIME : NEVER}
    />
  );
}
