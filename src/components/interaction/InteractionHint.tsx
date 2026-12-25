import type { Entity } from "koota";
import { useTag } from "koota/react";
import type { Vector3Tuple } from "three";
import { IS_TOUCH } from "../../device";
import { IsFocused } from "../../interaction/traits";
import Billboard from "../world-ui/Billboard";
import Box from "../world-ui/Box";
import Fade from "../world-ui/Fade";
import { useFade } from "../world-ui/fadeContext";
import Label from "../world-ui/Label";
import { BROWN, CREAM, FRONT_LAYER, LIGHT } from "../world-ui/theme";

interface InteractionHintProps {
  entity: Entity;
  showLine?: boolean;
  labelPosition?: Vector3Tuple;
  /** What `E` or a tap does, where it isn't clear. `textWidth` is in pixels. */
  text?: string;
  textWidth?: number;
  /** What it is, over the key. */
  caption?: string;
}

const LINE_HEIGHT = 0.4;

/** In pixels, with the plate for the text next to the key. */
const KEY_SIZE = 80;
const KEY = IS_TOUCH ? { text: "Tap", textSize: 25, size: 60 } : { text: "E", textSize: 36, size: 52 };
const PLATE_HEIGHT = 56;
const PLATE_GAP = 8;
const PLATE_MARGIN = 18;
const CAPTION_HEIGHT = 64;

/** From the item up to the label, with a dot at its start. */
function Line() {
  const { opacity } = useFade();

  return (
    <>
      <mesh position={[0, LINE_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.005, 0.005, LINE_HEIGHT, 8]} />
        <meshBasicNodeMaterial color={LIGHT} opacityNode={opacity} transparent depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.025, 16, 8]} />
        <meshBasicNodeMaterial color={LIGHT} opacityNode={opacity} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

export default function InteractionHint({
  entity,
  labelPosition = [0, 0.75, 0],
  showLine = true,
  text,
  textWidth = 0,
  caption,
}: InteractionHintProps) {
  const show = useTag(entity, IsFocused);

  return (
    <group position={labelPosition}>
      <Fade visible={show}>
        <Billboard position={[0, showLine ? LINE_HEIGHT : 0, 0]} phoneScale={1.5}>
          <Box width={KEY_SIZE} height={KEY_SIZE} color={LIGHT} />
          <Box width={KEY.size} height={KEY.size} radius={KEY.size / 2} color={BROWN} renderOrder={FRONT_LAYER} />
          <Label size={KEY.textSize}>{KEY.text}</Label>
          {caption && (
            <Label
              size={25}
              letterSpacing={1}
              color={CREAM}
              anchor="left"
              position={[-KEY_SIZE / 2, CAPTION_HEIGHT, 0]}
              shadow
            >
              {caption}
            </Label>
          )}
          {text && (
            <group position-x={KEY_SIZE / 2 + PLATE_GAP}>
              <Box
                width={textWidth + 2 * PLATE_MARGIN}
                height={PLATE_HEIGHT}
                color={BROWN}
                position={[textWidth / 2 + PLATE_MARGIN, 0, 0]}
              />
              <Label size={30} letterSpacing={1} anchor="left" position={[PLATE_MARGIN, 0, 0]}>
                {text}
              </Label>
            </group>
          )}
        </Billboard>
        {showLine && <Line />}
      </Fade>
    </group>
  );
}
