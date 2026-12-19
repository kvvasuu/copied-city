import { useQueryFirst, useTrait } from "koota/react";
import { createRef } from "react";
import { AdditiveBlending, DoubleSide, type Group } from "three";
import { color, floor, fract, mix, sin, smoothstep, step, uv } from "three/tsl";
import { MeshBasicNodeMaterial, type Node } from "three/webgpu";
import { Hologram, IsTower, LastHit } from "../../../combat/traits";
import { gameTime } from "../../../gameClock";
import { createEventProgress, createEventTime, NEVER, towerPulse } from "../interactive/eventProgress";
import { RED } from "../../world-ui/theme";
import useTowerLostAt from "./useTowerLostAt";

/** In meters. */
const RADIUS = 2.7;
const GLOW_HEIGHT = 4;
const SQUARES_HEIGHT = 3;
const MIDDLE = 2;

/** How long it takes to rise, and to sink once the tower is lost, in seconds. */
const APPEAR_TIME = 1;
const SINK_TIME = 1.2;

/** Of the squares around the tower and from its bottom to the top. */
const CELLS = 200;
/** Two for each square that climbs up a column: for how fast it is and where it starts. */
const SEEDS = [
  [127.1, 311.7],
  [74.3, 53.9],
  [19.7, 241.3],
];
/** In cells. */
const TAIL = 3;

const createHologramMaterial = (colorNode: Node<"vec3">, opacity: Node<"float">) => {
  // Its upper edge rises from the ground, and goes back there
  const edge = createEventProgress("appearedAt", APPEAR_TIME).sub(createEventProgress("lostAt", SINK_TIME));
  const risen = edge.mul(1.1).sub(uv().y).mul(10).clamp(0, 1);

  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    forceSinglePass: true,
  });
  material.colorNode = colorNode;
  material.opacityNode = opacity.mul(risen);
  return material;
};

const createHit = () => towerPulse(createEventTime("hitAt"));

/** White light from the ground. A hit turns it red, and it goes higher. */
function createGlowMaterial() {
  const hit = createHit();
  return createHologramMaterial(
    mix(color("#ffffff").mul(1.2), color(RED).mul(3), hit),
    uv()
      .y.oneMinus()
      .pow(mix(5, 2, hit))
      .mul(mix(0.35, 0.6, hit)),
  );
}

/** Small squares that climb up, with a tail. */
function createSquaresMaterial() {
  const cell = uv().mul(CELLS);
  const random = (seed: number) => fract(sin(floor(cell.x).mul(seed)).mul(43758.5453));
  const [first, second, third] = SEEDS.map(([speed, start]) => {
    const climbed = fract(gameTime.mul(random(speed).mul(0.07).add(0.04)).add(random(start)));
    const behind = climbed
      .mul(CELLS + 4)
      .sub(2)
      .sub(cell.y);
    return smoothstep(0, TAIL, behind).oneMinus().mul(step(0, behind));
  });
  const { x, y } = fract(cell);
  const square = step(0.12, x).mul(step(x, 0.88)).mul(step(0.12, y)).mul(step(y, 0.88));

  return createHologramMaterial(
    mix(color("#ffffff").mul(1.8), color(RED).mul(4), createHit()),
    first.add(second).add(third).clamp(0, 1).mul(square).mul(0.45),
  );
}

const glow = createGlowMaterial();
const squares = createSquaresMaterial();

/** The player can't go through it, also while it's off. Shots can. */
export const towerHologram = createRef<Group>();

/** Light around the tower once the enemies come. Red for a moment after the tower is hit, and gone once it's lost. */
export default function TowerHologram() {
  const tower = useQueryFirst(IsTower);
  const hologram = useTrait(tower, Hologram);
  const lastHit = useTrait(tower, LastHit);
  const lostAt = useTowerLostAt();
  const events = { appearedAt: hologram?.shownAt ?? NEVER, hitAt: lastHit?.time ?? -NEVER, lostAt };

  return (
    <group ref={towerHologram} position-y={MIDDLE} visible={!!hologram}>
      <mesh material={glow} userData={events}>
        <cylinderGeometry args={[RADIUS, RADIUS, GLOW_HEIGHT, 32, 1, true]} />
      </mesh>
      <mesh material={squares} userData={events} renderOrder={1}>
        <cylinderGeometry args={[RADIUS, RADIUS, SQUARES_HEIGHT, 16, 1, true]} />
      </mesh>
    </group>
  );
}
