import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import type { Object3D } from "three";
import { InspectorBase, type Material, type Mesh, type WebGPURenderer } from "three/webgpu";
import { useStatusStore } from "../../stores/statusStore";
import { upgradeActions } from "../../upgrades/actions";
import { waveActions } from "../../waves/actions";
import { world } from "../../world";
import useKeyPress from "../functional/useKeyPress";
import { debugPanel } from "./DebugPanel";

/** How often the numbers change, in milliseconds. */
const INTERVAL = 500;

/** The parts of three's backend that its types leave out. */
interface TimedBackend {
  trackTimestamp: boolean;
  timestampQueryPool: { render: { timestamps: Map<string, number>; frames: number[] } | null };
}

const withoutFrame = (uid: string) => uid.slice(0, uid.lastIndexOf(":"));

/** Adds up the time that the graphics card spends in each pass. */
class PassTimer extends InspectorBase {
  readonly times = new Map<string, number>();
  frames = 0;
  private readonly names = new Map<string, string>();

  beginRender(uid: string, scene: Object3D) {
    const pass = withoutFrame(uid);
    if (this.names.has(pass)) return;
    const name = scene.name || ((scene as Mesh).material as Material | undefined)?.name || scene.type;
    // Passes of one effect go together, like "Bloom [ High Pass ]" and "Bloom [ Composite ]"
    this.names.set(pass, name.split(/ \[|\./)[0]);
  }

  async collect(renderer: WebGPURenderer) {
    await renderer.resolveTimestampsAsync("render");
    const queries = (renderer.backend as unknown as TimedBackend).timestampQueryPool.render;
    if (!queries) return;
    this.frames += queries.frames.length;
    for (const [uid, time] of queries.timestamps) {
      const name = this.names.get(withoutFrame(uid)) ?? "Other";
      this.times.set(name, (this.times.get(name) ?? 0) + time);
    }
  }

  reset() {
    this.frames = 0;
    this.times.clear();
  }
}

const row = (name: string, value: string) => name.padEnd(16) + value.padStart(10);
const ms = (time: number) => `${time.toFixed(2)} ms`;

function Stats() {
  const renderer = useThree((state) => state.renderer) as WebGPURenderer;
  const [passes] = useState(() => new PassTimer());
  const [stats] = useState(() => ({ since: 0, frames: 0, slowest: 0, jsStart: 0, js: 0, last: 0, collecting: false }));

  useKeyPress("KeyN", () => waveActions(world).skip());
  useKeyPress("KeyU", () => {
    const { gameStarted, page } = useStatusStore.getState();
    if (gameStarted && !page) upgradeActions(world).offer();
  });

  useEffect(() => {
    const backend = renderer.backend as unknown as TimedBackend;
    const { inspector } = renderer;
    renderer.inspector = passes;
    backend.trackTimestamp = renderer.hasFeature("timestamp-query");
    return () => {
      renderer.inspector = inspector;
      backend.trackTimestamp = false;
    };
  }, [renderer, passes]);

  useFrame(
    () => {
      const now = performance.now();
      stats.jsStart = now;
      if (stats.last > 0) stats.slowest = Math.max(stats.slowest, now - stats.last);
      stats.last = now;
    },
    { phase: "start", priority: Infinity },
  );

  useFrame(
    () => {
      const now = performance.now();
      stats.frames++;
      stats.js += now - stats.jsStart;
      if (!stats.collecting) {
        stats.collecting = true;
        passes.collect(renderer).finally(() => (stats.collecting = false));
      }

      const time = now - stats.since;
      if (time < INTERVAL || !debugPanel.current) return;
      const { drawCalls, triangles } = renderer.info.render;
      const gpu = [...passes.times].map(([name, sum]) => [name, sum / passes.frames] as const).sort((a, b) => b[1] - a[1]);
      debugPanel.current.textContent = [
        row("FPS", ((stats.frames * 1000) / time).toFixed(0)),
        row("Slowest frame", ms(stats.slowest)),
        row("JS", ms(stats.js / stats.frames)),
        row("GPU", gpu.length > 0 ? ms(gpu.reduce((sum, [, time]) => sum + time, 0)) : "no data"),
        ...gpu.map(([name, time]) => row(`  ${name}`, ms(time))),
        row("Draw calls", String(drawCalls)),
        row("Triangles", `${(triangles / 1000).toFixed(0)}k`),
        row("Next wave", "N"),
        row("Upgrade", "U"),
      ].join("\n");
      Object.assign(stats, { since: now, frames: 0, slowest: 0, js: 0 });
      passes.reset();
    },
    { phase: "finish", priority: -Infinity },
  );

  return null;
}

/** The backquote key shows how long frames take, and lets others skip waves and upgrade. Costs nothing while hidden. */
export default function DebugStats() {
  const debug = useStatusStore((state) => state.debug);
  useKeyPress("Backquote", () => useStatusStore.setState({ debug: !debug }));
  return debug && <Stats />;
}
