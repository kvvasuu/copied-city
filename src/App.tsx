import { BlendCurves } from "@pmndrs/klipp";
import { Klipp, type KlippProps } from "@pmndrs/klipp/react";
import { Canvas } from "@react-three/fiber";
import { useTrait, WorldProvider } from "koota/react";
import { Suspense, useMemo, type ReactNode } from "react";
import DebugPanel from "./components/debug/DebugPanel";
import DebugStats from "./components/debug/DebugStats";
import { CameraController } from "./components/functional/CameraController";
import GameLoop from "./components/functional/GameLoop";
import PixelSaver from "./components/functional/PixelSaver";
import PostProcessing from "./components/functional/PostProcessing";
import { Preload } from "./components/functional/Preload";
import Sounds from "./components/functional/Sounds";
import BossBar from "./components/hud/BossBar";
import ControlsScreen from "./components/hud/ControlsScreen";
import DefeatScreen from "./components/hud/DefeatScreen";
import FpsCounter from "./components/hud/FpsCounter";
import HudLayer from "./components/hud/HudLayer";
import MainMenu from "./components/hud/MainMenu";
import PauseScreen from "./components/hud/PauseScreen";
import SettingsScreen from "./components/hud/SettingsScreen";
import SightCaption from "./components/hud/SightCaption";
import TouchControls from "./components/hud/TouchControls";
import UpgradeScreen from "./components/hud/UpgradeScreen";
import VictoryScreen from "./components/hud/VictoryScreen";
import WaveTitle from "./components/hud/WaveTitle";
import Loading from "./components/loading/Loading";
import { Scene } from "./components/scene/Scene";
import Sky, { SUN_POSITION } from "./components/scene/Sky";
import { IS_TOUCH } from "./device";
import { loadSounds } from "./sound/sounds";
import { useStatusStore } from "./stores/statusStore";
import { LEAVE_TIME } from "./victory/config";
import { Victory } from "./victory/traits";
import { world } from "./world";

/**
 * Pixels of the canvas in one of the page. A phone has more of its own, and a text needs some of them, but it doesn't have
 * the graphics card of a computer.
 */
const PIXEL_RATIO = IS_TOUCH ? Math.min(devicePixelRatio, 1.5) : 1;
const SHADOW_MAP_SIZE = IS_TOUCH ? 2048 : 4096;

const cut = { curve: BlendCurves.linear, time: 0 };

const customBlends: NonNullable<KlippProps["customBlends"]> = [
  { to: "tower", blend: { damping: 0.6 } },
  { from: "tower", blend: { damping: 0.6 } },
  { to: "victory", blend: { curve: BlendCurves.easeInOut, time: 2 } },
  // There before the tower falls apart
  { to: "collapse", blend: { curve: BlendCurves.easeInOut, time: 1.5 } },
  // Up to the sky, and back to the player
  { to: "boss", blend: cut },
  { from: "boss", blend: { curve: BlendCurves.easeInOut, time: 1.3 } },
  // Back to the menu, which can be from the other side of the city
  { to: "start", blend: cut },
  // To the start of a new run
  { from: "collapse", blend: cut },
];
/** In a run that starts at the tower, the menu is on the other side of the city too. */
const fromMenu = { from: "start", blend: cut };
/** To the start of a new run, or back to the player who goes on. */
const fromVictory = { from: "victory", blend: cut };
const wayBack = { from: "victory", blend: { curve: BlendCurves.easeInOut, time: LEAVE_TIME } };

/** On its own, so that a new run doesn't render the whole scene again. */
function Director({ children }: { children: ReactNode }) {
  const start = useStatusStore((state) => state.start);
  const leaving = useTrait(world, Victory)!.stage === "leaving";
  const blends = useMemo(
    () => [...customBlends, leaving ? wayBack : fromVictory, ...(start === "tower" ? [fromMenu] : [])],
    [start, leaving],
  );
  return (
    <Klipp defaultBlend={{ damping: 0.5 }} customBlends={blends}>
      {children}
    </Klipp>
  );
}

export default function App() {
  return (
    <WorldProvider world={world}>
      <Loading />

      <DebugPanel />

      <Canvas
        renderer={{
          antialias: false,
          forceWebGL: false,
          shadows: true,
        }}
        dpr={PIXEL_RATIO}
        camera={{
          position: [0, 0, 0],
          fov: 80,
          far: 100,
        }}
        forceEven
      >
        <GameLoop />
        <Sounds />
        <DebugStats />
        {IS_TOUCH && <PixelSaver />}

        {/* Around the scene too, so <MeshObstacles> in it reach the cameras. */}
        <Director>
          <CameraController />

          <PostProcessing />
          <Suspense fallback={null}>
            <Scene />
            <directionalLight
              position={SUN_POSITION}
              intensity={2}
              color={0xffffff}
              castShadow
              shadow-mapSize-width={SHADOW_MAP_SIZE}
              shadow-mapSize-height={SHADOW_MAP_SIZE}
              shadow-camera-near={0.5}
              shadow-camera-far={100}
              shadow-camera-left={-50}
              shadow-camera-right={50}
              shadow-camera-top={50}
              shadow-camera-bottom={-50}
              shadow-bias={-0.001}
              shadow-normalBias={0.005}
              shadow-blurSamples={20}
            />
            <fog args={[0xfafafa, 5, 100]} attach="fog" />

            <Sky />

            <HudLayer>
              {IS_TOUCH && <TouchControls />}
              <SightCaption />
              <WaveTitle />
              <BossBar />
              <MainMenu />
              <PauseScreen />
              <ControlsScreen />
              <SettingsScreen />
              <UpgradeScreen />
              <DefeatScreen />
              <VictoryScreen />
              <FpsCounter />
            </HudLayer>

            <Preload
              all
              onStart={loadSounds}
              onComplete={() => {
                useStatusStore.setState({ sceneRendered: true });
              }}
            />
          </Suspense>
        </Director>
      </Canvas>
    </WorldProvider>
  );
}
