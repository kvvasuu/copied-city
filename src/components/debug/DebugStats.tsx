import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import type { Object3D } from "three";
import { InspectorBase, type ComputeNode, type Material, type Mesh, type WebGPURenderer } from "three/webgpu";
import { useStatusStore } from "../../stores/statusStore";
import { upgradeActions } from "../../upgrades/actions";
import { waveActions } from "../../waves/actions";
import { world } from "../../world";
import useKeyPress from "../functional/useKeyPress";
import { debugPanel } from "./DebugPanel";

/** How often the numbers change, in milliseconds. */
const INTERVAL = 500;

/** When a pass and those inside it began and ended, in milliseconds. Without the times in WebGL. */
type Span = ReturnType<WebGPURenderer["backend"]["endTimer"]>;

/** Adds up the time that the graphics card spends in each pass. */
class PassTimer extends InspectorBase {
  readonly times = new Map<string, number>();
  /** The passes that go on, each inside the one before it. */
  private readonly passes: { name: string; timer: object | null; inner: Span[] }[] = [];

  beginRender(_uid: string, scene: Object3D) {
    const name = scene.name || ((scene as Mesh).material as Material | undefined)?.name || scene.type;
    // Passes of one effect go together, like "Bloom / High Pass" and "Bloom / Composite"
    this.beginPass(name.split(" / ")[0]);
  }

  finishRender() {
    this.finishPass();
  }

  beginCompute(_uid: string, { name }: ComputeNode) {
    this.beginPass(name);
  }

  finishCompute() {
    this.finishPass();
  }

  private beginPass(name: string) {
    this.passes.push({ name, timer: this.getRenderer().backend.beginTimer(), inner: [] });
  }

  private finishPass() {
    const { name, timer, inner } = this.passes.pop()!;
    const span = this.getRenderer().backend.endTimer(timer);
    this.passes.at(-1)?.inner.push(span);
    this.add(name, span, inner);
  }

  /** The graphics card gets to a pass once it's done with those inside, which have times of their own. */
  private async add(name: string, whole: Span, inner: Span[]) {
    const { start, end } = (await whole) ?? {};
    if (start == null || end == null) return;
    const ownStart = (await Promise.all(inner)).reduce((last, part) => Math.max(last, part?.end ?? 0), start);
    this.times.set(name, (this.times.get(name) ?? 0) + end - ownStart);
  }
}

const row = (name: string, value: string) => name.padEnd(16) + value.padStart(10);
const ms = (time: number) => `${time.toFixed(2)} ms`;

function Stats() {
  const renderer = useThree((state) => state.renderer) as WebGPURenderer;
  const [passes] = useState(() => new PassTimer());
  const [stats] = useState(() => ({ since: 0, frames: 0, slowest: 0, jsStart: 0, js: 0, last: 0 }));

  useKeyPress("KeyN", () => waveActions(world).skip());
  useKeyPress("KeyU", () => {
    const { gameStarted, page } = useStatusStore.getState();
    if (gameStarted && !page) upgradeActions(world).offer();
  });

  useEffect(() => {
    const { inspector } = renderer;
    renderer.inspector = passes;
    return () => {
      renderer.inspector = inspector;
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

      const time = now - stats.since;
      if (time < INTERVAL || !debugPanel.current) return;
      const { drawCalls, triangles } = renderer.info.render;
      const gpu = [...passes.times].map(([name, sum]) => [name, sum / stats.frames] as const).sort((a, b) => b[1] - a[1]);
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
      passes.times.clear();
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
