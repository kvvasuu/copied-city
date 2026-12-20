import Box from "../world-ui/Box";
import Keys, { getKeysWidth } from "../world-ui/Keys";
import Label from "../world-ui/Label";
import { BROWN } from "../world-ui/theme";
import { BUTTON_HEIGHT, BUTTON_TEXT } from "./Button";
import Page, { CONTENT_TOP } from "./Page";
import { useHalfSize } from "./units";

const CONTROLS = [
  { column: 0, row: 0, keys: ["W", "A", "S", "D"], action: "Move" },
  { column: 0, row: 1, keys: ["Space"], action: "Jump" },
  { column: 0, row: 2, keys: ["Shift"], action: "Dash" },
  { column: 0, row: 3.8, keys: ["Wheel"], action: "Camera distance" },
  { column: 0, row: 4.8, keys: ["F"], action: "First person" },
  { column: 1, row: 0, keys: ["Left mouse"], action: "Shoot" },
  { column: 1, row: 1, keys: ["Right mouse"], action: "Aim" },
  { column: 1, row: 2, keys: ["Q"], action: "Lock on a target" },
  { column: 1, row: 3.8, keys: ["E"], action: "Interact" },
  { column: 1, row: 4.8, keys: ["Esc"], action: "Pause" },
];

const ROW = 67;
/** From the left and the right edge of the screen. */
const LEFT = 712;
const RIGHT = 62;
const COLUMN_GAP = 38;
/** On a very wide screen the rest of it stays empty. */
const MAX_WIDTH = 554;
const KEYS_MARGIN = 13;

export default function ControlsScreen() {
  const { halfWidth } = useHalfSize();
  const width = Math.min((2 * halfWidth - LEFT - RIGHT - COLUMN_GAP) / 2, MAX_WIDTH);

  return (
    <Page name="controls" title="CONTROLS">
      {CONTROLS.map(({ column, row, keys, action }) => (
        <group
          key={action}
          position={[LEFT + column * (width + COLUMN_GAP), -CONTENT_TOP - BUTTON_HEIGHT / 2 - row * ROW, 0]}
        >
          {/* A new one for each width, as materials keep the nodes they started with */}
          <Box key={width} width={width} height={BUTTON_HEIGHT} color={BROWN} opacity={0.2} position={[width / 2, 0, 0]} />
          <group position-x={KEYS_MARGIN}>
            <Keys keys={keys} onPaper />
          </group>
          <Label
            {...BUTTON_TEXT}
            color={BROWN}
            anchor="left"
            position={[2 * KEYS_MARGIN - 4 + getKeysWidth(keys), 0, 0]}
          >
            {`:${action}`}
          </Label>
        </group>
      ))}
    </Page>
  );
}
