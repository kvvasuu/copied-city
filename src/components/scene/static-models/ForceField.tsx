import { useQueryFirst, useTrait } from "koota/react";
import { AdditiveBlending, DoubleSide } from "three";
import {
  cameraPosition,
  color,
  distance,
  float,
  floor,
  fract,
  mix,
  positionWorld,
  sin,
  smoothstep,
  step,
  uniform,
  uv,
  vec2,
} from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { gameTime } from "../../../gameClock";
import { characterStatus } from "../../../player/characterStatus";
import { Hologram, IsTower } from "../../../tower/traits";
import { createEventProgress, NEVER } from "../interactive/eventProgress";

/** Across the only way to the tower, which is on the side with the lower x. In meters. */
export const FIELD_X = -11;
/** From the wall on one side of the street to the other, along the z axis. */
const FROM = 13.6;
const TO = 31.9;
const WIDTH = TO - FROM;
const HEIGHT = 5;

/** Of its squares, in meters. */
const CELL = 0.3;
/** How close to the player it lights up, in meters. */
const REACH = 5.5;
/** How long it takes to rise, in seconds. */
const APPEAR_TIME = 1.2;

/** Squares of light like the ones around the tower. Only some of them glow, and more around the player. */
function createFieldMaterial() {
  const cell = uv().mul(vec2(WIDTH / CELL, HEIGHT / CELL));
  const { x, y } = fract(cell);
  const square = step(0.1, x).mul(step(x, 0.9)).mul(step(0.1, y)).mul(step(y, 0.9));
  const { x: column, y: row } = floor(cell);
  const random = fract(sin(column.mul(127.1).add(row.mul(311.7))).mul(43758.5453));
  const shimmer = sin(gameTime.mul(1.4).add(random.mul(Math.PI * 2)))
    .mul(0.5)
    .add(0.5)
    .pow(8);

  const toPlayer = distance(positionWorld, uniform(characterStatus.renderPosition));
  const near = smoothstep(0.5, REACH, toPlayer).oneMinus().pow(2);
  const ripple = sin(toPlayer.mul(5).sub(gameTime.mul(6))).mul(0.3).add(0.7);

  const up = uv().y;
  const ground = up.oneMinus().pow(6).mul(0.35);
  const squares = shimmer.mul(0.35).add(near.mul(ripple)).mul(square).mul(up.mul(0.8).oneMinus());
  const risen = createEventProgress("appearedAt", APPEAR_TIME).mul(1.1).sub(up).mul(10).clamp(0, 1);
  // A camera behind the player can be on the other side, and has to see through it
  const seen = float(FIELD_X).sub(cameraPosition.x).add(1).clamp(0.12, 1);

  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    forceSinglePass: true,
  });
  // Brighter than white for the bloom
  material.colorNode = color("#ffffff").mul(mix(1.6, 3, near));
  material.opacityNode = ground.add(squares).clamp(0, 1).mul(risen).mul(seen);
  return material;
}

const material = createFieldMaterial();

/** Closes the way back once the tower is defended. The player can't go through it, shots and cameras can. */
export default function ForceField() {
  const tower = useQueryFirst(IsTower);
  const hologram = useTrait(tower, Hologram);

  return (
    <mesh
      material={material}
      position={[FIELD_X, HEIGHT / 2, (FROM + TO) / 2]}
      rotation-y={-Math.PI / 2}
      visible={!!hologram}
      userData-appearedAt={hologram?.shownAt ?? NEVER}
    >
      <planeGeometry args={[WIDTH, HEIGHT]} />
    </mesh>
  );
}
