import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { Mesh } from "three";
import type { WebGPURenderer } from "three/webgpu";
import { debris, pushDebris } from "../../../debris/bursts";
import { MAX_PIECES, PUSH, REACH } from "../../../debris/config";
import { characterStatus } from "../../../player/characterStatus";
import { useStatusStore } from "../../../stores/statusStore";
import { Time } from "../../../time/traits";
import { world } from "../../../world";
import useImpact from "../../player/useImpact";
import { useCity } from "../static-models/CopiedCity";
import { drawHeightMap } from "./heightMap";
import { clearPieces, createPiece, createPieceMaterial, movePieces, throwPieces, uniforms } from "./pieces";

/** From the middle of the player to the ground as it lands, in meters. */
const GROUND_DISTANCE = 1;

const geometry = createPiece();
const material = createPieceMaterial();

/** What enemies and the tower leave behind. Compute shaders move it, so that it costs the processor next to nothing. */
export default function Debris() {
  const mesh = useRef<Mesh>(null);
  const hasPieces = useRef(false);
  const renderer = useThree((state) => state.renderer) as WebGPURenderer;
  const { nodes } = useCity();

  useLayoutEffect(() => drawHeightMap([nodes.Buildings.geometry, nodes.Ground.geometry]), [nodes]);

  useImpact(([, landed], strength) => {
    if (landed === 0) return;
    const { position } = characterStatus;
    pushDebris(position.clone().setY(position.y - GROUND_DISTANCE), REACH.landing, PUSH.landing * strength);
  });

  useFrame(() => {
    const { sceneRendered } = useStatusStore.getState();
    const { delta } = world.get(Time)!;
    const { player, dash, amount, oldest, seed, light, ...burstUniforms } = uniforms;

    if (debris.cleared) {
      debris.cleared = false;
      hasPieces.current = false;
      amount.value = 0;
      renderer.compute(clearPieces);
      // Throws nothing, but its shader is ready then
      renderer.compute(throwPieces);
    }

    for (const burst of debris.bursts) {
      if (burst.amount > 0) hasPieces.current = true;
      if (!hasPieces.current) continue;
      amount.value = Math.min(burst.amount, MAX_PIECES);
      seed.value++;
      light.value = burst.isLight ? 1 : 0;
      burstUniforms.origin.value.copy(burst.origin);
      burstUniforms.spread.value.copy(burst.spread);
      burstUniforms.velocity.value.copy(burst.velocity);
      burstUniforms.speed.value = burst.speed;
      burstUniforms.reach.value = burst.reach;
      burstUniforms.push.value = burst.push;
      renderer.compute(throwPieces);
      oldest.value = (oldest.value + amount.value) % MAX_PIECES;
    }
    debris.bursts.length = 0;

    // Also behind the loading screen, so that nothing compiles when the first pieces fly
    const isShown = hasPieces.current || !sceneRendered;
    mesh.current!.visible = isShown;
    if (!isShown || delta === 0) return;
    uniforms.delta.value = Math.min(delta, 1 / 30);
    player.value.copy(characterStatus.position);
    if (characterStatus.dashing) dash.value.copy(characterStatus.linvel);
    else dash.value.set(0, 0, 0);
    renderer.compute(movePieces);
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      count={MAX_PIECES}
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}
