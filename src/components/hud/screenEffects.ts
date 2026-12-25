import { Color } from "three";
import {
  abs,
  float,
  floor,
  length,
  max,
  min,
  mix,
  mod,
  remapClamp,
  round,
  screenCoordinate,
  screenUV,
  smoothstep,
  step,
  uniform,
  vec2,
} from "three/tsl";
import type { Node } from "three/webgpu";
import { IS_TOUCH } from "../../device";
import { NEVER, progressSince, towerPulse } from "../scene/interactive/eventProgress";
import { boxDistance } from "../world-ui/shapes";
import { LIGHT, RED } from "../world-ui/theme";
import { tearRows } from "./tear";
import { screenHeight, screenPoint, screenWidth, sharp, toPixels } from "./units";

/** How much of each there is, from 0 to 1. */
export const cinematicBars = uniform(0);
export const logoOpacity = uniform(0);
export const menuGrid = uniform(0);
export const lifeOpacity = uniform(0);
/** What is left of the tower, and when it was hit last, in seconds of the game. */
export const life = uniform(1);
export const towerHitAt = uniform(-NEVER);

/** For nodes that mix colors as the screen shows them. */
export const displayColor = (color: string) => uniform(new Color(color).convertLinearToSRGB());

const light = displayColor(LIGHT);
/** Brighter than the one of the theme, because it's thin and gone in a moment. */
const alarm = displayColor(RED).mul(1.4);

/** Of the bars of cinematic shots, as a part of the screen, and at least, for a phone on its side. */
export const BAR_HEIGHT = 0.09;
export const MIN_BAR_HEIGHT = 76;
/** Of the shadow along the edges. */
const SHADOW_WIDTH = 400;
/** Top left corner and size of the logo. */
const LOGO_MARGIN = 32;
const LOGO_SIZE = 80;
/** Left end and middle of the bar of life, and how long it is. An upright phone needs room for a button next to it. */
const LIFE_LEFT = IS_TOUCH ? 62 : 92;
const LIFE_TOP = 63.5;
const LIFE_WIDTH = 351;
/** How long a hit tears it into rows, in seconds, how high they are and how far they can jump. */
const LIFE_TEAR_TIME = 0.5;
const LIFE_ROW = 4;
const LIFE_TEAR = 60;
/** It gets red from the first to the second, as a part of all life. Never as red as a hit, so that one still shows. */
const LOW_LIFE = [0.6, 0.1];
const LOW_LIFE_RED = 0.7;
/** Of the grid, also in `Loading.css`, and how much its lines darken. */
const CELL = 7;
const LINE = 1.6;
const LINE_STRENGTH = 0.06;

/** The fine grid of the menus, in whole pixels so that all lines look the same. */
export function grid(color: Node<"vec3">, amount: Node<"float">) {
  const cell = max(4, round(toPixels.mul(CELL)));
  const line = max(1, round(toPixels.mul(LINE)));
  const lines = step(mod(screenCoordinate, vec2(cell)), vec2(line)).mul(amount).mul(LINE_STRENGTH).oneMinus();
  return color.mul(lines.x).mul(lines.y);
}

const inside = smoothstep(
  -SHADOW_WIDTH,
  SHADOW_WIDTH,
  min(screenPoint, vec2(screenWidth, screenHeight).sub(screenPoint)),
);
/** The shadow along the edges of the screen, 0 in the middle. */
export const edgeShadow = inside.x.mul(inside.y).oneMinus();

/** The same shape as `Logo` in the loading screen. */
function logoDistance() {
  const scale = 600 / LOGO_SIZE;
  const p = screenPoint.sub(LOGO_MARGIN).mul(scale);
  const box = (x: number, y: number, width: number, height: number) =>
    boxDistance(p.sub(vec2(x + width / 2, y + height / 2)), vec2(width / 2, height / 2));
  return [
    box(242, 119, 238, 115),
    box(365, 119, 115, 238),
    box(242, 365, 115, 115),
    box(119, 242, 115, 115),
  ]
    .reduce((a, b) => min(a, b), box(242, 242, 115, 115) as Node<"float">)
    .div(scale);
}

/**
 * A bar with a thin line and some marks around it. Where it is empty it is see-through.
 * The less is left, the redder it is. A hit turns it all red for a moment, together with the hologram.
 */
function lifeBar(color: Node<"vec3">) {
  const end = LIFE_WIDTH / 2;
  const torn = progressSince(towerHitAt, LIFE_TEAR_TIME).oneMinus();
  const shift = tearRows(floor(screenPoint.y.div(LIFE_ROW)), torn, 0.7).mul(LIFE_TEAR);
  const x = screenPoint.x.sub(LIFE_LEFT + end).add(shift);
  const y = screenPoint.y.sub(LIFE_TOP);
  const toLine = y.sub(17);

  const bar = boxDistance(vec2(x, y), vec2(end, 4.7));
  const line = boxDistance(vec2(x, toLine), vec2(end, 1.3));
  const thinLine = boxDistance(vec2(x, y.sub(11.3)), vec2(end, 0.6));
  const corners = boxDistance(vec2(abs(x).sub(end - 2.5), y.add(13.8)), vec2(2.5, 2.5));
  const ring = abs(length(vec2(x.add(end + 14), toLine)).sub(6.2)).sub(0.8);
  const dot = length(vec2(x.sub(end + 10.5), toLine)).sub(3.5);
  const marks = min(min(line, corners), min(ring, dot));

  const full = mix(0.25, 1, step(x.div(LIFE_WIDTH).add(0.5), life));
  const opacity = max(max(sharp(marks), sharp(bar).mul(full)), sharp(thinLine).mul(0.5));
  const low = remapClamp(life, LOW_LIFE[1], LOW_LIFE[0], LOW_LIFE_RED, 0);
  const red = max(low, towerPulse(towerHitAt));
  return mix(color, mix(light, alarm, red), opacity.mul(lifeOpacity).mul(0.9));
}

/** What lies over the whole picture: a shadow along the edges, the bars of cinematic shots, the logo and the life. */
export function screenEffects(picture: Node<"vec3">) {
  const shadow = edgeShadow.mul(0.25).mul(menuGrid.add(1));
  const barHeight = max(BAR_HEIGHT, float(MIN_BAR_HEIGHT).div(screenHeight));
  const bars = step(float(0.5).sub(cinematicBars.mul(barHeight)), screenUV.y.sub(0.5).abs()).mul(0.4);

  const shaded = grid(picture, menuGrid).mul(shadow.oneMinus()).mul(bars.oneMinus());
  return lifeBar(mix(shaded, light, sharp(logoDistance()).mul(logoOpacity)));
}
