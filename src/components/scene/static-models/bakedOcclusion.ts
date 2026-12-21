import { float, materialAO } from "three/tsl";

/**
 * The `aoMap` of a material, for its `aoNode`. The bake already has the light that bounces between the walls, and three
 * adds that again, for the color 0.8 of the city. This curve takes it back, to within 1 percent.
 */
export const bakedOcclusion = materialAO.div(
  float(2.877).sub(materialAO.mul(0.434)).sub(materialAO.mul(materialAO).mul(1.443)),
);
