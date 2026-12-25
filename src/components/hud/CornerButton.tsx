import type { ReactNode } from "react";
import { IS_TOUCH } from "../../device";
import Box from "../world-ui/Box";
import Fade from "../world-ui/Fade";
import usePointer from "./usePointer";

export const CORNER_BUTTON_HEIGHT = IS_TOUCH ? 66 : 44;

interface CornerButtonProps {
  width: number;
  /** Of the plate under the pointer. */
  color: string;
  enabled: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** A small button without a plate until the pointer is on it. */
export default function CornerButton({ width, color, enabled, onClick, children }: CornerButtonProps) {
  const { hovered, handlers } = usePointer(enabled, onClick);

  return (
    <group position={[-width / 2, CORNER_BUTTON_HEIGHT / 2, 0]} {...handlers}>
      {/* The pointer finds it while it is hidden too */}
      <Fade visible={hovered}>
        <Box width={width} height={CORNER_BUTTON_HEIGHT} color={color} />
      </Fade>
      {children}
    </group>
  );
}
