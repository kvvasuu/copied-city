import { useThree } from "@react-three/fiber";
import { clamp, float, screenCoordinate, screenSize } from "three/tsl";
import type { Node } from "three/webgpu";

/** Height of the screen in the units of the HUD, which are pixels at 1080p. */
export const HUD_HEIGHT = 1080;

/** From the middle of the screen to its right edge. */
export const useHalfWidth = () =>
  useThree((state) => ((HUD_HEIGHT / 2) * state.size.width) / state.size.height);

/** Pixels in one unit. */
export const toPixels = screenSize.y.div(HUD_HEIGHT);
/** From the top left corner of the screen. */
export const screenPoint = screenCoordinate.div(toPixels);
export const screenWidth = screenSize.x.div(toPixels);

/** The same as `coverage`, for distances in units of the HUD, which can also jump. */
export const sharp = (distance: Node<"float">) => clamp(float(0.5).sub(distance.mul(toPixels)), 0, 1);
