import Box from "./Box";
import Label from "./Label";
import { BROWN, CREAM, FRONT_LAYER, PAPER } from "./theme";

const SIZE = 26;
const GAP = 8;

const getKeyWidth = (name: string) => (name.length === 1 ? SIZE : 20 + name.length * 9);
export const getKeysWidth = (keys: string[]) => keys.reduce((sum, key) => sum + getKeyWidth(key) + GAP, -GAP);

interface KeysProps {
  /** Of the keyboard or the mouse, by name. */
  keys: string[];
  /** Dark ones, for the pages. */
  onPaper?: boolean;
}

/** Keys side by side, from the middle of the left edge. */
export default function Keys({ keys, onPaper = false }: KeysProps) {
  return keys.map((name, index) => {
    const width = getKeyWidth(name);
    const before = index ? getKeysWidth(keys.slice(0, index)) + GAP : 0;
    return (
      <group key={name} position-x={before + width / 2}>
        <Box width={width} height={SIZE} radius={3} color={onPaper ? BROWN : PAPER} renderOrder={FRONT_LAYER} />
        <Label size={16} color={onPaper ? CREAM : BROWN}>
          {name}
        </Label>
      </group>
    );
  });
}
