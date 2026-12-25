import { useFrame, useThree } from "@react-three/fiber";
import { Not } from "koota";
import { useQueryFirst } from "koota/react";
import { clamp, lerp, remapClamp, smoothstep } from "math";
import { easing, spring, spring2 } from "math/time";
import { useEffect, useRef, useState } from "react";
import { Vector3, type Camera, type Group } from "three";
import { abs, length, max, min, mod, positionGeometry, select, uniform, vec2 } from "three/tsl";
import { Boss } from "../../boss/traits";
import { Health } from "../../combat/traits";
import { IS_TOUCH } from "../../device";
import { Position } from "../../ecs/traits";
import { Landing } from "../../enemies/traits";
import { afterSeconds, gameTime } from "../../gameClock";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { uiClock } from "../../uiClock";
import Fade from "../world-ui/Fade";
import Label from "../world-ui/Label";
import Shape from "../world-ui/Shape";
import { boxDistance } from "../world-ui/shapes";
import { BACK_LAYER, BROWN, CREAM, LIGHT } from "../world-ui/theme";
import { sharp, useHalfSize } from "./units";

const NAME = "Behemoth";
const LETTERS = [..."-WARNING-"];

/** In seconds from its start: the strip closes to a line, which goes up, gets short and then follows the boss. */
const DELAY = 0.7;
const CLOSE = [1.6, 1.85];
const RISE = [1.95, 2.25];
const SHORTEN = [2.25, 2.55];
const FOLLOW = [2.8, 3.6];
/** How long the letters take to spread. */
const SPREAD_TIME = 1.2;

/** Of the strip, and what its dots take over and under it. */
const STRIP_HEIGHT = 180;
const DOTS_HEIGHT = 44;
/** From one letter to the next. */
const SPACING = 46;
/** Of the bar, from its middle to its ends, and of the thin line at first. */
const BAR = { width: 150, height: 5 };
const LINE_WIDTH = 564;
/** Where the line goes up to, as a part of the way from the middle of the screen to its top. */
const TOP = 0.54;
/** How close to the edges of the screen the bar gets, when the boss is out of it. On a phone it stays under the button. */
const MARGIN = { x: 210, y: IS_TOUCH ? 148 : 90 };
/** On a phone the line goes as far up as it can, over what the pod says. */
const getTop = (halfHeight: number) => (IS_TOUCH ? halfHeight - MARGIN.y : TOP * halfHeight);
/** Between the ends of the thin line and the edges of a narrow screen. */
const LINE_MARGIN = 30;
/** Over the ground under the boss, in meters. */
const ANCHOR_HEIGHT = 4.6;
/** How slowly it follows, and how slowly lost life leaves it. */
const FOLLOW_TIME = 0.12;
const LOSE_TIME = 0.35;

/** From the middle to the upper edge of the strip, and how much there is of it and its dots. */
const stripHeight = uniform(0);
const stripOpacity = uniform(0);
/** From the middle of the bar to its ends, and how much there is of it. */
const barWidth = uniform(0);
const barOpacity = uniform(0);
/** The same of the thin line, and how high it is over the bar. */
const lineWidth = uniform(0);
const lineY = uniform(0);
/** What is left of its life, and what was left a moment ago. From 0 to 1. */
const life = uniform(1);
const lastLife = uniform(1);

/** A plate with a row of dashes and three dots each along both edges. */
function createStrip() {
  const { x, y } = positionGeometry;
  const plate = sharp(abs(y).sub(stripHeight)).mul(0.96);

  const out = abs(y).sub(STRIP_HEIGHT / 2);
  const cell = abs(mod(x, 68).sub(34));
  const line = abs(out.sub(19)).sub(0.6);
  const dash = boxDistance(vec2(cell.sub(34), out.sub(19)), vec2(5, 2.5));
  const dots = min(length(vec2(cell.sub(6), out.sub(28))), length(vec2(cell, out.sub(38)))).sub(2.4);
  const marks = sharp(min(min(line, dash), dots)).mul(0.75);
  return max(plate, marks).mul(stripOpacity);
}

/** The bar of life under a thin line. Lost life fades out. */
function createBar() {
  const { x, y } = positionGeometry;
  const at = x.div(barWidth).mul(0.5).add(0.5);
  const full = select(at.lessThan(life), 1, select(at.lessThan(lastLife), 0.55, 0.22));
  const bar = sharp(boxDistance(vec2(x, y), vec2(barWidth, BAR.height))).mul(full).mul(barOpacity);

  const toLine = y.sub(lineY);
  const line = boxDistance(vec2(x, toLine), vec2(lineWidth, 0.8));
  const ends = length(vec2(abs(x).sub(lineWidth).sub(7), toLine)).sub(2.6);
  return max(bar, sharp(min(line, ends)));
}

const strip = createStrip();
const bar = createBar();

const anchor = new Vector3();
const target: [number, number] = [0, 0];

/** Sets `target` to where something is on the screen, or to the closest place at its edge. */
function findOnScreen({ x, z }: Vector3, camera: Camera, halfWidth: number, halfHeight: number) {
  anchor.set(x, ANCHOR_HEIGHT, z).applyMatrix4(camera.matrixWorldInverse);
  const isBehind = anchor.z > -0.1;
  const side = anchor.x < 0 ? -1 : 1;
  anchor.applyMatrix4(camera.projectionMatrix);
  const maxX = halfWidth - MARGIN.x;
  const maxY = halfHeight - MARGIN.y;
  target[0] = isBehind ? side * maxX : clamp(anchor.x * halfWidth, -maxX, maxX);
  target[1] = isBehind ? getTop(halfHeight) : clamp(anchor.y * halfHeight, 0, maxY);
}

/** Warns of the boss with a strip over the screen. That turns into the bar of its life, which stays over it. */
export default function BossBar() {
  const { halfWidth, halfHeight } = useHalfSize();
  const game = useThree((state) => state.previousRoot!);
  const boss = useQueryFirst(Boss, Not(Landing));
  const cinematic = useCameraStore((state) => state.cinematicMode);
  const paused = useStatusStore((state) => state.paused);
  const [warning, setWarning] = useState(false);
  const [isStarted, setStarted] = useState(false);

  const group = useRef<Group>(null);
  const name = useRef<Group>(null);
  const letters = useRef<Group>(null);
  const [place] = useState(() => spring2.create());
  const [shownLife] = useState(() => spring.create(1));

  useEffect(() => {
    if (!boss) return;
    const start = boss.get(Boss)!.startsAt + DELAY;
    const cancels = [
      afterSeconds(start - gameTime.value, () => {
        setStarted(true);
        setWarning(true);
      }),
      afterSeconds(start + CLOSE[1] - gameTime.value, () => setWarning(false)),
    ];
    place.velocity = [0, 0];
    shownLife.value = 1;
    return () => {
      cancels.forEach((cancel) => cancel());
      setStarted(false);
      setWarning(false);
    };
  }, [boss, place, shownLife]);

  useFrame(() => {
    if (!boss?.isAlive() || !isStarted || !group.current || !name.current || !letters.current) return;
    const time = gameTime.value - boss.get(Boss)!.startsAt - DELAY;
    const close = easing.cubicInOut(remapClamp(time, CLOSE[0], CLOSE[1], 0, 1));
    const rise = easing.cubicInOut(remapClamp(time, RISE[0], RISE[1], 0, 1));
    const shorten = easing.cubicOut(remapClamp(time, SHORTEN[0], SHORTEN[1], 0, 1));

    // It flickers as it shows up
    stripOpacity.value = time > 0.06 && time < 0.14 ? 0.7 : 1 - smoothstep(0.8, 1, close);
    stripHeight.value = lerp(STRIP_HEIGHT / 2, BAR.height, close);
    barOpacity.value = smoothstep(0.6, 1, close);
    barWidth.value = lerp(halfWidth, BAR.width, shorten);
    lineWidth.value = lerp(Math.min(LINE_WIDTH, halfWidth - LINE_MARGIN), BAR.width, shorten);
    lineY.value = lerp(-18, 14, close);
    name.current.position.y = lerp(-52, 32, close);

    const spread = SPACING * easing.expoOut(Math.min(time / SPREAD_TIME, 1));
    letters.current.children.forEach((letter, i) => (letter.position.x = (i - (LETTERS.length - 1) / 2) * spread));

    const { value, max } = boss.get(Health)!;
    life.value = value / max;
    spring.damp(shownLife, life.value, LOSE_TIME, uiClock.delta);
    lastLife.value = shownLife.value;

    findOnScreen(boss.get(Position)!, game.getState().camera, halfWidth, halfHeight);
    const follow = smoothstep(FOLLOW[0], FOLLOW[1], time);
    target[0] *= follow;
    target[1] = lerp(getTop(halfHeight), target[1], follow);
    if (rise === 1) spring2.damp(place, target, FOLLOW_TIME, uiClock.delta);
    else {
      place.value[0] = target[0];
      place.value[1] = target[1];
    }
    group.current.position.set(place.value[0], place.value[1] * rise, 0);
  });

  const shown = isStarted && !paused && !cinematic;

  return (
    <>
      <Fade visible={shown && warning}>
        <Shape
          width={2 * halfWidth}
          height={STRIP_HEIGHT + 2 * DOTS_HEIGHT}
          color={BROWN}
          opacityNode={strip}
          renderOrder={BACK_LAYER}
        />
        <group ref={letters} position-y={28}>
          {LETTERS.map((letter, i) => (
            <group key={i}>
              <Label size={52} color={CREAM}>
                {letter}
              </Label>
            </group>
          ))}
        </group>
      </Fade>

      <Fade visible={shown}>
        <group ref={group}>
          <Shape width={2 * halfWidth} height={60} color={LIGHT} opacityNode={bar} />
          <group ref={name}>
            <Label size={22} letterSpacing={2} shadow>
              {NAME}
            </Label>
          </group>
        </group>
      </Fade>
    </>
  );
}
