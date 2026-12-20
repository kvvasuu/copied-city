import Keys, { getKeysWidth } from "../world-ui/Keys";
import Label from "../world-ui/Label";
import { BROWN } from "../world-ui/theme";

/** With the widths of the texts. */
const HINTS = {
  select: { keys: ["W", "S"], text: "Select", width: 87 },
  choose: { keys: ["A", "D"], text: "Select", width: 87 },
  adjust: { keys: ["A", "D"], text: "Adjust", width: 89 },
  confirm: { keys: ["Enter"], text: "Confirm", width: 109 },
  take: { keys: ["E"], text: "Confirm", width: 109 },
  back: { keys: ["Esc"], text: "Back", width: 68 },
};

/** Where they end and how high their middle is, from the bottom right corner of the screen. */
export const HINTS_RIGHT = 101;
export const HINTS_BOTTOM = 129;

const KEYS_GAP = 13;
const HINT_GAP = 46;

/** What the keys do on a screen, from right to left. */
export default function KeyHints({ hints }: { hints: (keyof typeof HINTS)[] }) {
  let right = 0;
  return hints.map((name) => {
    const { keys, text, width } = HINTS[name];
    const keysWidth = getKeysWidth(keys);
    const left = right - width - KEYS_GAP - keysWidth;
    right = left - HINT_GAP;
    return (
      <group key={name} position-x={left}>
        <Keys keys={keys} onPaper />
        <Label size={26} letterSpacing={1.5} color={BROWN} anchor="left" position={[keysWidth + KEYS_GAP, 0, 0]}>
          {text}
        </Label>
      </group>
    );
  });
}
