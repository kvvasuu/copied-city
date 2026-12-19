import { defineTextMaterial } from "@pmndrs/glyph/three";
import { createContext, useContext } from "react";
import { max, uniform, vec2 } from "three/tsl";

/**
 * One opacity for all the materials in a `<Fade>`, so fading only writes a uniform. `weight` is how far the letters grow to
 * the left and to the right, as a part of their size.
 */
export function createFade(initialOpacity: number, weight = 0.005) {
  const opacity = uniform(initialOpacity);
  const textMaterial = defineTextMaterial((context) => {
    const material = context.createDefaultMaterial();
    material.fog = false;
    let ink = context.shader.opacity;
    if (context.kind === "glyph" && context.format === "pmndrs.slug") {
      const { coverageAt, renderCoordinate } = context.shader;
      const shift = vec2(weight, 0);
      ink = max(coverageAt(renderCoordinate.sub(shift)), coverageAt(renderCoordinate.add(shift)));
    }
    material.opacityNode = ink.mul(opacity);
    return material;
  });
  return { opacity, textMaterial };
}

export const FadeContext = createContext(createFade(1));

export const useFade = () => useContext(FadeContext);
