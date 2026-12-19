import { dot, floor, hash, mix, screenCoordinate, sin, uniform, uv, vec2, vec3 } from "three/tsl";
import type { Node, TextureNode } from "three/webgpu";
import { gameTime } from "../../gameClock";
import { edgeShadow } from "./screenEffects";
import { moment, tearRows } from "./tear";
import { screenWidth } from "./units";

/** How disturbed the picture is, and how much of its color is gone. From 0 to 1. */
export const glitch = uniform(0);
export const drain = uniform(0);

/** How many of the rows can move, and how far, as a part of the screen. */
const TORN_ROWS = 0.35;
const TEAR = 0.12;
/** How far red goes to one side and the other colors to the other, in pixels at 1080p. */
const SPLIT = 9;

const luminance = vec3(0.2126, 0.7152, 0.0722);

/** The picture of a pod that has been hit: rows jump to the side and colors split. Without energy they fade too. */
export function disturb(picture: TextureNode) {
  // Rows of another height each time
  const row = floor(uv().y.mul(mix(8, 45, hash(moment))));
  const shift = tearRows(row, glitch, TORN_ROWS).mul(TEAR);

  const split = glitch.mul(SPLIT).div(screenWidth);
  const at = (side: number) => picture.sample(uv().add(vec2(shift.add(split.mul(side)), 0)));
  const color = vec3(at(1).r, at(-1).gb);

  const lines = sin(screenCoordinate.y.mul(1.4).add(gameTime.mul(9))).mul(0.06);
  const dark = edgeShadow.mul(0.5).add(0.2).add(lines);
  const faded = vec3(dot(color, luminance)).mul(dark.oneMinus());
  return mix(color, faded, drain.mul(0.85)) as Node<"vec3">;
}
