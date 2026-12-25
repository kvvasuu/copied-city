import { useThree } from "@react-three/fiber";
import { clamp, float, min, screenCoordinate, screenSize, uniform } from "three/tsl";
import type { Node } from "three/webgpu";
import { IS_TOUCH } from "../../device";

/**
 * The least of the screen in the units of the HUD, which are pixels at 1080p. The widest page still fits in it, so on a
 * narrow screen the whole HUD gets smaller. A phone has fewer of them, so that everything is big enough to read and to
 * touch, and the pages are laid out for that. Also in `Loading.css`.
 */
const MIN_WIDTH = IS_TOUCH ? 540 : 1600;
const MIN_HEIGHT = IS_TOUCH ? 540 : 1080;

interface Size {
  width: number;
  height: number;
}

/** One unit in pixels of the page. On a tablet it doesn't get any bigger, as fingers don't either. */
export function getUnit({ width, height }: Size) {
  const unit = Math.min(width / MIN_WIDTH, height / MIN_HEIGHT);
  return IS_TOUCH ? Math.min(unit, 1) : unit;
}

/** From the middle of the screen to its right and its upper edge. */
export function useHalfSize() {
  const size = useThree((state) => state.size);
  const unit = getUnit(size);
  return {
    halfWidth: size.width / unit / 2,
    halfHeight: size.height / unit / 2,
    isPortrait: size.width < size.height,
  };
}

const pixelRatio = uniform(1).onRenderUpdate(({ renderer }) => renderer!.getPixelRatio());
const fitting = min(screenSize.x.div(MIN_WIDTH), screenSize.y.div(MIN_HEIGHT));
/** Pixels in one unit. */
export const toPixels = IS_TOUCH ? min(fitting, pixelRatio) : fitting;
/** From the top left corner of the screen. */
export const screenPoint = screenCoordinate.div(toPixels);
export const screenWidth = screenSize.x.div(toPixels);
export const screenHeight = screenSize.y.div(toPixels);

/** The same as `coverage`, for distances in units of the HUD, which can also jump. */
export const sharp = (distance: Node<"float">) => clamp(float(0.5).sub(distance.mul(toPixels)), 0, 1);
