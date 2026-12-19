import { useFrame } from "@react-three/fiber";
import { useRenderPipeline } from "@react-three/tsl";
import { useHas, useQueryFirst, useTrait } from "koota/react";
import { spring } from "math/time";
import { useCallback, useState } from "react";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { smaa } from "three/addons/tsl/display/SMAANode.js";
import { renderOutput, vec4 } from "three/tsl";
import { Health, Hologram, IsTower } from "../../combat/traits";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { uiClock } from "../../uiClock";
import { cinematicBars, life, lifeOpacity, menuGrid, screenEffects } from "../hud/screenEffects";

const FADE_TIME = 0.2;

export default function PostProcessing() {
  const setupPostProcessing = useCallback(({ renderPipeline, passes }: any) => {
    const scenePass = passes.scenePass;
    const bloomPass = bloom(scenePass, 0.1, 0.01, 0.9);

    // SMAA detects edges on display-referred colors, so tone mapping and sRGB run before it.
    // No camera jitter, so Klipp's viewOffset (GroupFraming / screenPosition) stays intact.
    renderPipeline.outputColorTransform = false;
    const picture = smaa(renderOutput(scenePass.add(bloomPass))) as any;
    renderPipeline.outputNode = vec4(screenEffects(picture.rgb), 1);
  }, []);

  useRenderPipeline(setupPostProcessing);

  const [cinematic] = useState(() => spring.create());
  const [menu] = useState(() => spring.create(1));
  const [shownLife] = useState(() => spring.create(1));
  const [lifeBar] = useState(() => spring.create());
  const tower = useQueryFirst(IsTower, Health);
  const health = useTrait(tower, Health);
  const defended = useHas(tower, Hologram);
  useFrame(() => {
    const { cinematicMode } = useCameraStore.getState();
    spring.damp(cinematic, cinematicMode ? 1 : 0, FADE_TIME, uiClock.delta);
    spring.damp(menu, useStatusStore.getState().gameStarted ? 0 : 1, FADE_TIME, uiClock.delta);
    cinematicBars.value = cinematic.value;
    menuGrid.value = menu.value;

    spring.damp(shownLife, health ? health.value / health.max : 1, FADE_TIME, uiClock.delta);
    life.value = shownLife.value;
    // Once there is something to defend the tower from
    spring.damp(lifeBar, defended && !cinematicMode ? 1 : 0, FADE_TIME, uiClock.delta);
    lifeOpacity.value = lifeBar.value;
  });

  return null;
}
