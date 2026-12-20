import { useFrame } from "@react-three/fiber";
import { spring } from "math/time";
import { useRef, useState } from "react";
import type { Mesh } from "three";
import { GOALS } from "../../../guide/config";
import { Guide } from "../../../guide/traits";
import { world } from "../../../world";
import { lineGeometry, lineMaterial } from "./skyLine";

/** As a multiple of the line over an upgrade, as the player sees it from farther away. */
const WIDTH = 2;
const SHOW_TIME = 0.15;

/** A line to the sky where the player has to go. It disappears there and shows up at the next place. */
export default function GuideLine() {
  const mesh = useRef<Mesh>(null);
  const shown = useRef(0);
  const [width] = useState(() => spring.create());

  useFrame(({ delta }) => {
    if (!mesh.current) return;
    const { goal } = world.get(Guide)!;
    if (goal !== null && width.value < 0.01) shown.current = goal;
    spring.damp(width, goal === shown.current ? WIDTH : 0, SHOW_TIME, delta);

    mesh.current.position.fromArray(GOALS[shown.current].position);
    mesh.current.scale.set(width.value, 1, width.value);
    mesh.current.visible = width.value > 0.01;
  });

  return <mesh ref={mesh} geometry={lineGeometry} material={lineMaterial} visible={false} frustumCulled={false} />;
}
