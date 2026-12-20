import { useThree } from "@react-three/fiber";
import { clamp, float, min, screenCoordinate, screenSize } from "three/tsl";
import type { Node } from "three/webgpu";

/**
 * The least of the screen in the units of the HUD, which are pixels at 1080p. The widest page still fits in it, so on a
 * narrow screen the whole HUD gets smaller. Also in `Loading.css`.
 */
const MIN_WIDTH = 1600;
const MIN_HEIGHT = 1080;

/** From the middle of the screen to its right and its upper edge. */
export function useHalfSize() {
  const { width, height } = useThree((state) => state.size);
  const unit = Math.min(width / MIN_WIDTH, height / MIN_HEIGHT);
  return { halfWidth: width / unit / 2, halfHeight: height / unit / 2 };
}

/** Pixels in one unit. */
export const toPixels = min(screenSize.x.div(MIN_WIDTH), screenSize.y.div(MIN_HEIGHT));
/** From the top left corner of the screen. */
export const screenPoint = screenCoordinate.div(toPixels);
export const screenWidth = screenSize.x.div(toPixels);
export const screenHeight = screenSize.y.div(toPixels);

/** The same as `coverage`, for distances in units of the HUD, which can also jump. */
export const sharp = (distance: Node<"float">) => clamp(float(0.5).sub(distance.mul(toPixels)), 0, 1);
