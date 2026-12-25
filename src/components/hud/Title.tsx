import Label from "../world-ui/Label";
import { useHalfSize } from "./units";

const SPACING = 38;
/** About as wide as a letter is, and what stays free on both sides of the screen together. */
const LETTER_WIDTH = 32;
const MARGIN = 50;

/** What a screen over the game is, around its middle. Its letters are closer together where they wouldn't fit. */
export default function Title({ children, color }: { children: string; color?: string }) {
  const room = (2 * useHalfSize().halfWidth - MARGIN) / children.length;
  const spacing = Math.min(room - LETTER_WIDTH, SPACING);

  return (
    // There is a space after the last letter too
    <Label size={48} letterSpacing={spacing} color={color} position={[spacing / 2, 0, 0]}>
      {children}
    </Label>
  );
}
