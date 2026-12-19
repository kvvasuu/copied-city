import { useFrame } from "@react-three/fiber";
import type { Entity } from "koota";
import { useTag, useTrait } from "koota/react";
import { spring } from "math/time";
import { useRef, useState } from "react";
import { BoxGeometry, CylinderGeometry, type Group, type Mesh } from "three";
import {
  color,
  dot,
  instanceIndex,
  normalGeometry,
  positionGeometry,
  select,
  sin,
  smoothstep,
  step,
  uniform,
  vec3,
} from "three/tsl";
import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from "three/webgpu";
import { Position } from "../../../ecs/traits";
import { gameTime } from "../../../gameClock";
import { IsFocused } from "../../../interaction/traits";
import { UPGRADE_HEIGHT, UPGRADE_TIME } from "../../../items/config";
import { IsHidden, PickedUp } from "../../../items/traits";
import { useStatusStore } from "../../../stores/statusStore";
import InteractionHint from "../../interaction/InteractionHint";
import { BROWN } from "../../world-ui/theme";
import { DIAGONAL_QUAT } from "../RotatingCube";
import { createEventProgress, NEVER } from "./eventProgress";

/** In meters. */
const CUBE_SIZE = 0.13;
const CORE_SIZE = 0.1;
/** From the middle to the cubes, closed and open. */
const GAP = { closed: 0.01, open: 0.04, burst: 0.25 };
/** How far it rises as the cubes fly apart, so that none gets into the ground. */
const RISE = 0.2;
const OPEN_TIME = 0.12;
const REVEAL_TIME = 0.25;
/** In radians per second. */
const SPIN_SPEED = 0.6;
/** Eight cubes and the core. */
const COUNT = 9;
const geometry = new BoxGeometry();

/** From the upgrade to the sky, so that the player finds it. In meters. */
const LINE_RADIUS = 0.04;
const LINE_HEIGHT = 60;
const lineGeometry = new CylinderGeometry(LINE_RADIUS, LINE_RADIUS, LINE_HEIGHT, 8, 1, true);
lineGeometry.translate(0, LINE_HEIGHT / 2, 0);
const lineMaterial = new MeshBasicNodeMaterial({ color: "#ffb52e", fog: false });

/**
 * Eight cubes around a glowing core, as one. They move apart as the mesh's `userData.open` goes from 0 to 1.
 * Once the upgrade is picked up, the core flashes and they fly apart.
 */
function createUpgradeMaterial() {
  const isCore = instanceIndex.equal(COUNT - 1);
  const side = (axis: number) => instanceIndex.shiftRight(axis).bitAnd(1).toFloat().mul(2).sub(1);
  const corner = vec3(side(0), side(1), side(2));
  const open = uniform(0).onObjectUpdate(({ object }) => object?.userData.open);
  const progress = createEventProgress("pickedUpAt", UPGRADE_TIME);
  const burst = progress.oneMinus().pow(3).oneMinus();
  const flash = smoothstep(0, 0.15, progress).mul(smoothstep(0.15, 0.7, progress).oneMinus());

  const gap = open
    .mul(GAP.open - GAP.closed)
    .add(GAP.closed)
    .add(burst.mul(GAP.burst));
  const cubeSize = smoothstep(0.2, 0.9, progress).oneMinus().mul(CUBE_SIZE);
  const coreSize = smoothstep(0.3, 0.8, progress).oneMinus().mul(CORE_SIZE).mul(flash.add(1));

  const shape = select(
    isCore,
    positionGeometry.mul(coreSize),
    positionGeometry.mul(cubeSize).add(corner.mul(gap.add(CUBE_SIZE / 2))),
  );
  // On its corner, so its diagonal points up
  const up = vec3(1, 1, 1).normalize();

  // The core lights the sides turned to it
  const lit = select(isCore, 1, step(dot(normalGeometry, corner), 0)).toVarying();
  const falloff = smoothstep(0.05, 0.25, shape.toVarying().length()).oneMinus();
  const pulse = sin(gameTime.mul(2.5)).mul(0.2).add(0.8);

  const material = new MeshStandardNodeMaterial({ color: BROWN });
  material.positionNode = shape.add(up.mul(burst.mul(RISE)));
  // Brighter than white for the bloom
  material.emissiveNode = color("#ffb52e").mul(lit).mul(falloff).mul(pulse).mul(flash.mul(2).add(1)).mul(4);
  return material;
}

const material = createUpgradeMaterial();

/** A cube like the ones over the city. It opens when the player can take it. */
export default function Upgrade({ entity }: { entity: Entity }) {
  const focused = useTag(entity, IsFocused);
  const hidden = useTag(entity, IsHidden);
  // Drawn once behind the loading screen, so that nothing compiles when it shows up
  const sceneRendered = useStatusStore((state) => state.sceneRendered);
  const pickedUp = useTrait(entity, PickedUp);
  const spin = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const line = useRef<Mesh>(null);
  const [open] = useState(() => spring.create());
  const [size] = useState(() => spring.create());
  const [lineWidth] = useState(() => spring.create());

  useFrame(({ delta }) => {
    if (!spin.current || !mesh.current || !line.current) return;
    spring.damp(open, focused ? 1 : 0, OPEN_TIME, delta);
    mesh.current.userData.open = open.value;
    spin.current.rotation.y = gameTime.value * SPIN_SPEED;

    spring.damp(size, hidden ? 0 : 1, REVEAL_TIME, delta);
    spin.current.scale.setScalar(size.value);
    spin.current.visible = size.value > 0.01 || !sceneRendered;

    spring.damp(lineWidth, hidden || pickedUp ? 0 : 1, REVEAL_TIME, delta);
    line.current.scale.set(lineWidth.value, 1, lineWidth.value);
    line.current.visible = lineWidth.value > 0.01 || !sceneRendered;
  });

  return (
    // A copy, as the place changes when the upgrade shows up
    <group position={entity.get(Position)!.toArray()}>
      <mesh ref={line} geometry={lineGeometry} material={lineMaterial} position-y={UPGRADE_HEIGHT} frustumCulled={false} />
      <InteractionHint entity={entity} labelPosition={[0, 0.75, 0]} />
      <group ref={spin} position={[0, UPGRADE_HEIGHT, 0]}>
        <mesh
          ref={mesh}
          geometry={geometry}
          material={material}
          count={COUNT}
          quaternion={DIAGONAL_QUAT}
          userData-open={0}
          userData-pickedUpAt={pickedUp?.start ?? NEVER}
          frustumCulled={false}
          castShadow
          receiveShadow
        />
      </group>
    </group>
  );
}
