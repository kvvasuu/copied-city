import { useMemo } from "react";
import { mix, screenUV, sRGBTransferEOTF, textureBicubicLevel, vec2, vec3, viewportMipTexture } from "three/tsl";
import type { Node, ViewportTextureNode } from "three/webgpu";
import { useFade } from "../world-ui/fadeContext";
import { BACK_LAYER } from "../world-ui/theme";
import { displayColor } from "./screenEffects";
import { screenWidth, useHalfSize } from "./units";

/**
 * Which mipmap of the picture it ends at. Each one blurs twice as much. Not a whole number: `textureBicubicLevel` takes the
 * size of a wrong mipmap just below one, and the fade stays there for a few frames.
 */
const BLUR = 2.8;

/** Copied when a veil is drawn. Shared, as only one is at a time. */
const picture = viewportMipTexture() as ViewportTextureNode;

interface VeilProps {
  color: string;
  /** How much of the color there is, from 0 to 1. */
  strength: number;
  /** How far red goes to one side and the other colors to the other, as through a bad lens. */
  fringe?: number;
}

/** Blurs and tints the picture behind a screen. */
export default function Veil({ color, strength, fringe = 0 }: VeilProps) {
  const { halfWidth, halfHeight } = useHalfSize();
  const { opacity } = useFade();

  const colorNode = useMemo(() => {
    const blur = (side: number) => {
      const moved = screenUV.add(vec2(opacity.mul(side * fringe).div(screenWidth), 0));
      return textureBicubicLevel(picture.sample(moved), opacity.mul(BLUR)) as unknown as Node<"vec4">;
    };
    const blurred = fringe ? vec3(blur(1).r, blur(-1).gb) : blur(0).rgb;
    // The picture already has the colors of the screen, and `HudLayer` converts to them
    return sRGBTransferEOTF(mix(blurred, displayColor(color), strength)) as Node<"vec3">;
  }, [opacity, color, strength, fringe]);

  return (
    <mesh renderOrder={BACK_LAYER - 2}>
      <planeGeometry args={[2 * halfWidth, 2 * halfHeight]} />
      <meshBasicNodeMaterial
        colorNode={colorNode}
        opacityNode={opacity}
        transparent
        depthTest={false}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
