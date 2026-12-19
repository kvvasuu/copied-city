import { useQueryFirst, useTrait } from "koota/react";
import { createRef } from "react";
import { AdditiveBlending, DoubleSide, type Group } from "three";
import {
  color,
  float,
  floor,
  fract,
  instanceIndex,
  mix,
  positionGeometry,
  select,
  sin,
  smoothstep,
  step,
  uv,
  vec3,
} from "three/tsl";
import { MeshBasicNodeMaterial, type Node } from "three/webgpu";
import { LastHit } from "../../../combat/traits";
import { gameTime } from "../../../gameClock";
import { Hologram, IsTower } from "../../../tower/traits";
import { CHARGE_TIME, FLARE_TIME } from "../../../victory/config";
import { Victory } from "../../../victory/traits";
import { world } from "../../../world";
import { RED } from "../../world-ui/theme";
import { createEventProgress, createEventTime, NEVER, progressSince, towerPulse } from "../interactive/eventProgress";
import useTowerLostAt from "./useTowerLostAt";

/** In meters. */
const RADIUS = 2.7;
const GLOW_HEIGHT = 4;
const SQUARES_HEIGHT = 3;
const MIDDLE = 2;

/** How long it takes to rise, and to sink once the tower is lost, in seconds. */
const APPEAR_TIME = 1;
const SINK_TIME = 1.2;
/** How long it gathers light once the tower is saved, and how long it then takes to burn out. */
const GATHER_TIME = FLARE_TIME - CHARGE_TIME;
const FLARE_FADE_TIME = 2.5;
/** Of the rings of light around it: one that it gathers, and some that burst out of it, again and again. */
const GATHER_RADIUS = 14;
const WAVES = 3;
const WAVE_INTERVAL = 0.22;
const WAVE_TIME = 2.2;
const WAVE_RADIUS = 32;
const WAVES_PERIOD = 4;
/** How bright they are after the first time. */
const LATER_WAVES = 0.4;
/** How long it takes them to fade once the player goes on. */
const WAVES_FADE_TIME = 0.8;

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
const createGathered = () => progressSince(createEventTime("flareAt").sub(GATHER_TIME), GATHER_TIME).pow(2);
const createFlare = () => createGathered().mul(createEventProgress("flareAt", FLARE_FADE_TIME).oneMinus().pow(2));

/** White light from the ground. A hit turns it red, and it goes higher. Once the tower is saved it goes over all of it. */
function createGlowMaterial() {
  const hit = createHit();
  const flare = createFlare();
  const material = createHologramMaterial(
    mix(color("#ffffff").mul(mix(1.2, 4, flare)), color(RED).mul(3), hit),
    uv()
      .y.oneMinus()
      .pow(mix(mix(5, 2, hit), 0.8, flare))
      .mul(mix(mix(0.35, 0.6, hit), 1, flare)),
  );
  const { x, y, z } = positionGeometry;
  material.positionNode = vec3(x, y.add(MIDDLE).mul(flare.mul(1.8).add(1)).sub(MIDDLE), z);
  return material;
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
    first.add(second).add(third).clamp(0, 1).mul(square).mul(mix(0.45, 1, createFlare())),
  );
}

/**
 * Rings of light once the tower is saved. The last one closes in on it, then the others go out over the streets, lower and
 * weaker the farther they get.
 */
function createRingsMaterial() {
  const index = float(instanceIndex);
  const since = gameTime.sub(createEventTime("flareAt")).sub(index.mul(WAVE_INTERVAL));
  const left = fract(since.div(WAVES_PERIOD)).mul(WAVES_PERIOD / WAVE_TIME).min(1).oneMinus();
  const strength = step(0, since).mul(select(since.greaterThan(WAVES_PERIOD), LATER_WAVES, 1));

  const gathered = createGathered();
  const isGathered = instanceIndex.equal(WAVES);
  const radius = select(isGathered, mix(GATHER_RADIUS, RADIUS, gathered), mix(WAVE_RADIUS, RADIUS, left.mul(left)));
  const height = select(isGathered, 2, left.mul(3).add(1));
  const light = select(isGathered, gathered.mul(step(gathered, 0.999)), left.mul(strength)).mul(
    createEventProgress("leftAt", WAVES_FADE_TIME).oneMinus(),
  );

  const material = createHologramMaterial(color("#ffffff").mul(2), uv().y.oneMinus().pow(2).mul(light));
  const { x, y, z } = positionGeometry;
  material.positionNode = vec3(x.mul(radius), y.add(0.5).mul(height).sub(MIDDLE), z.mul(radius));
  return material;
}

const glow = createGlowMaterial();
const squares = createSquaresMaterial();
const rings = createRingsMaterial();

/** The player can't go through it, also while it's off. Shots can. */
export const towerHologram = createRef<Group>();

/**
 * Light around the tower once the enemies come. Red for a moment after the tower is hit, gone once it's lost, and all over
 * the place once it's saved.
 */
export default function TowerHologram() {
  const tower = useQueryFirst(IsTower);
  const hologram = useTrait(tower, Hologram);
  const lastHit = useTrait(tower, LastHit);
  const lostAt = useTowerLostAt();
  const { stage, at, leftAt } = useTrait(world, Victory)!;
  const saved = stage === "charging" || stage === "saved" || stage === "leaving";
  const events = {
    appearedAt: hologram?.shownAt ?? NEVER,
    hitAt: lastHit?.time ?? -NEVER,
    lostAt,
    flareAt: saved ? at + FLARE_TIME : NEVER,
    leftAt,
  };

  return (
    <group ref={towerHologram} position-y={MIDDLE} visible={!!hologram}>
      <mesh material={glow} userData={events}>
        <cylinderGeometry args={[RADIUS, RADIUS, GLOW_HEIGHT, 32, 1, true]} />
      </mesh>
      <mesh material={squares} userData={events} renderOrder={1}>
        <cylinderGeometry args={[RADIUS, RADIUS, SQUARES_HEIGHT, 16, 1, true]} />
      </mesh>
      <mesh
        material={rings}
        userData={events}
        count={WAVES + 1}
        renderOrder={2}
        visible={saved}
        frustumCulled={false}
      >
        <cylinderGeometry args={[1, 1, 1, 64, 1, true]} />
      </mesh>
    </group>
  );
}
