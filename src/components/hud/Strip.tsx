import { useMemo } from "react";
import { positionGeometry, smoothstep, uniform } from "three/tsl";
import Shape from "../world-ui/Shape";
import { BACK_LAYER, DARK_PLATE } from "../world-ui/theme";

/** How long it fades out on each side. */
const FADE = 260;
const OPACITY = 0.75;

interface StripProps {
  /** Of the part behind the text. The ends that fade out come on top of it. */
  width: number;
  height: number;
}

/** A dark band behind a text over the game. */
export default function Strip({ width, height }: StripProps) {
  // A uniform, so every strip shares one shader
  const opacityNode = useMemo(() => {
    const end = uniform(width / 2);
    return smoothstep(end, end.add(FADE), positionGeometry.x.abs()).oneMinus().mul(OPACITY);
  }, [width]);

  return (
    <Shape
      width={width + 2 * FADE}
      height={height}
      color={DARK_PLATE}
      opacityNode={opacityNode}
      renderOrder={BACK_LAYER}
    />
  );
}
