import { useFrame } from "@react-three/fiber";
import { useRenderPipeline } from "@react-three/tsl";
import { useHas, useQueryFirst, useTrait } from "koota/react";
import { remapClamp } from "math";
import { spring } from "math/time";
import { useCallback, useState } from "react";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { smaa } from "three/addons/tsl/display/SMAANode.js";
import { renderOutput, vec4 } from "three/tsl";
import { Health, LastHit } from "../../combat/traits";
import { gameTime } from "../../gameClock";
import { MAX_HITS } from "../../player/config";
import { Energy } from "../../player/traits";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { Hologram, IsTower } from "../../tower/traits";
import { uiClock } from "../../uiClock";
import { FLARE_TIME } from "../../victory/config";
import { Victory } from "../../victory/traits";
import { world } from "../../world";
import { disturb, drain, glitch } from "../hud/glitch";
import { cinematicBars, life, lifeOpacity, menuGrid, screenEffects, towerHitAt } from "../hud/screenEffects";

const FADE_TIME = 0.2;

/** How disturbed the picture is right after a blast, and then for as long as the pod has no energy. Less with some left. */
const HIT_TIME = 0.5;
const MAX_GLITCH = 0.5;
/** The same once the light of the saved tower bursts out. */
const FLARE_GLITCH = 0.7;

export default function PostProcessing() {
  const setupPostProcessing = useCallback<RenderPipelineMainCallback>(({ renderPipeline, passes }) => {
    const scenePass = passes.scenePass;
    const bloomPass = bloom(scenePass, 0.1, 0.01, 0.9);

    // SMAA detects edges on display-referred colors, so tone mapping and sRGB run before it.
    // No camera jitter, so Klipp's viewOffset (GroupFraming / screenPosition) stays intact.
    renderPipeline.outputColorTransform = false;
    const picture = smaa(renderOutput(scenePass.add(bloomPass))).getTextureNode();
    renderPipeline.outputNode = vec4(screenEffects(disturb(picture)), 1);
  }, []);

  useRenderPipeline(setupPostProcessing);

  const [cinematic] = useState(() => spring.create());
  const [menu] = useState(() => spring.create(1));
  const [shownLife] = useState(() => spring.create(1));
  const [lifeBar] = useState(() => spring.create());
  const [damage] = useState(() => spring.create());
  const [weakness] = useState(() => spring.create());
  const tower = useQueryFirst(IsTower, Health);
  const health = useTrait(tower, Health);
  const lastHit = useTrait(tower, LastHit);
  const defended = useHas(tower, Hologram);
  useFrame(() => {
    const { cinematicMode } = useCameraStore.getState();
    spring.damp(cinematic, cinematicMode ? 1 : 0, FADE_TIME, uiClock.delta);
    spring.damp(menu, useStatusStore.getState().gameStarted ? 0 : 1, FADE_TIME, uiClock.delta);
    cinematicBars.value = cinematic.value;
    menuGrid.value = menu.value;

    spring.damp(shownLife, health ? health.value / health.max : 1, FADE_TIME, uiClock.delta);
    life.value = shownLife.value;
    if (lastHit) towerHitAt.value = lastHit.time;
    // Once there is something to defend the tower from
    spring.damp(lifeBar, defended && !cinematicMode ? 1 : 0, FADE_TIME, uiClock.delta);
    lifeOpacity.value = lifeBar.value;

    const { hits, hitAt } = world.get(Energy)!;
    const lost = Math.min(hits / MAX_HITS, 1);
    spring.damp(damage, lost * MAX_GLITCH, FADE_TIME, uiClock.delta);
    const { stage, at } = world.get(Victory)!;
    const flare = stage === "saved" ? remapClamp(gameTime.value - at - FLARE_TIME, 0, HIT_TIME, FLARE_GLITCH, 0) : 0;
    glitch.value = Math.max(damage.value, flare, remapClamp(gameTime.value - hitAt, 0, HIT_TIME, 1, 0));
    spring.damp(weakness, lost === 1 ? 1 : 0, FADE_TIME, uiClock.delta);
    drain.value = weakness.value;
  });

  return null;
}
