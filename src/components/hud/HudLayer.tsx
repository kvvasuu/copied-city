import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ColorManagement, NoToneMapping, OrthographicCamera, Scene, type Group, type Object3D } from "three";
import { context, float, sRGBTransferOETF, vec4 } from "three/tsl";
import type { Node } from "three/webgpu";
import { useStatusStore } from "../../stores/statusStore";
import showAll from "../functional/showAll";
import { grid } from "./screenEffects";
import { useHalfSize } from "./units";

/** Nothing converts the colors after the HUD, so its materials do it. They draw the grid too, so it lies over everything. */
const toScreen = context({
  getOutput: (output: Node<"vec4">) =>
    vec4(grid(sRGBTransferOETF(output.rgb) as Node<"vec3">, float(1)), output.a),
});

const isVisible = (object: Object3D) => object.visible;

function createScene() {
  const scene = new Scene();
  scene.name = "HUD";
  return scene;
}

function createCamera() {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  // R3F leaves its size alone
  return Object.assign(camera, { manual: true });
}

/** `createPortal` keeps the first size of the canvas, and finds what is under the pointer with it. */
function PortalSize() {
  const size = useThree((state) => state.previousRoot!.getState().size);
  const set = useThree((state) => state.set);
  useLayoutEffect(() => set({ size }), [set, size]);
  return null;
}

/**
 * Draws its children over the finished frame, so without tone mapping, bloom and anti-aliasing, which blurs text. Straight
 * on the canvas, and only while any of them is visible.
 */
export default function HudLayer({ children }: { children: ReactNode }) {
  const { halfWidth, halfHeight } = useHalfSize();
  const content = useRef<Group>(null);
  const [scene] = useState(createScene);
  const [camera] = useState(createCamera);

  useEffect(() => {
    camera.right = halfWidth;
    camera.left = -halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }, [camera, halfWidth, halfHeight]);

  useFrame(
    ({ renderer }) => {
      // Under the loading screen, so that nothing compiles once the game runs
      const restore = useStatusStore.getState().sceneRendered ? undefined : showAll(scene);
      // Not the children of the scene: glyph adds its own, which are always visible
      if (!content.current?.children.some(isVisible)) return;

      const { autoClear, contextNode, outputColorSpace, toneMapping } = renderer;
      renderer.autoClear = false;
      renderer.contextNode = toScreen;
      renderer.outputColorSpace = ColorManagement.workingColorSpace;
      renderer.toneMapping = NoToneMapping;
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
      renderer.contextNode = contextNode;
      renderer.outputColorSpace = outputColorSpace;
      renderer.toneMapping = toneMapping;
      restore?.();
    },
    { phase: "finish" },
  );

  return createPortal(
    <>
      <PortalSize />
      <group ref={content}>{children}</group>
    </>,
    scene,
    { camera },
  );
}
