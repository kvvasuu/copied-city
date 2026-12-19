import Label from "../world-ui/Label";

const SPACING = 38;

/** What a screen over the game is, around its middle. */
export default function Title({ children, color }: { children: string; color?: string }) {
  return (
    // There is a space after the last letter too
    <Label size={48} letterSpacing={SPACING} color={color} position={[SPACING / 2, 0, 0]}>
      {children}
    </Label>
  );
}
