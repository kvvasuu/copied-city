import { Text, useSlug } from "@pmndrs/glyph/react";
import type { Vector3Tuple } from "three";
import { useFade } from "./fadeContext";
import { FRONT_LAYER, LIGHT, TEXT_LAYER } from "./theme";

/** Baked by `pnpm bake:font`, which also lists the characters it has. */
const FONT_URL = `${import.meta.env.BASE_URL}fonts/gothic-a1.font.glb`;

useSlug.preload(FONT_URL);

const SHADOW = "#37322a";
/** Of the shadow, to the right and down, as a part of the size. */
const SHADOW_OFFSET = 0.07;

interface LabelProps {
  children: string;
  size: number;
  color?: string;
  letterSpacing?: number;
  /** Which point of the text stands at `position`. */
  anchor?: "left" | "center" | "right";
  position?: Vector3Tuple;
  /** On a plate that is not much darker. */
  shadow?: boolean;
}

export default function Label({
  children,
  size,
  color = LIGHT,
  letterSpacing = 0,
  anchor = "center",
  position = [0, 0, 0],
  shadow = false,
}: LabelProps) {
  const font = useSlug(FONT_URL);
  const { textMaterial } = useFade();

  const [x, y, z] = position;
  const offset = size * SHADOW_OFFSET;
  const shared = { font, material: textMaterial, constraints: { anchor: { x: anchor, y: "middle" as const } } };

  return (
    <>
      {shadow && (
        <Text
          {...shared}
          style={{ fontSize: size, color: SHADOW, letterSpacing }}
          position={[x + offset, y - offset, z]}
          renderOrder={FRONT_LAYER}
        >
          {children}
        </Text>
      )}
      <Text
        {...shared}
        style={{ fontSize: size, color, letterSpacing }}
        position={position}
        renderOrder={TEXT_LAYER}
      >
        {children}
      </Text>
    </>
  );
}
