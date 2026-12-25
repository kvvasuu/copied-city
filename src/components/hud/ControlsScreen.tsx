import { IS_TOUCH } from "../../device";
import Box from "../world-ui/Box";
import Keys, { getKeysWidth } from "../world-ui/Keys";
import Label from "../world-ui/Label";
import { BROWN } from "../world-ui/theme";
import { BUTTON_HEIGHT, BUTTON_TEXT } from "./Button";
import Page, { CONTENT_TOP, usePageLeft } from "./Page";
import { useHalfSize } from "./units";

const KEYBOARD_CONTROLS = [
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
const TOUCH_CONTROLS = [
  { column: 0, row: 0, keys: ["Left thumb"], action: "Move" },
  { column: 0, row: 1, keys: ["Right thumb"], action: "Look" },
  { column: 0, row: 2, keys: ["Auto"], action: "Shoot" },
  { column: 0, row: 3, keys: [">>"], action: "Dash" },
  { column: 0, row: 4, keys: ["^"], action: "Jump" },
  { column: 0, row: 5, keys: ["Tap"], action: "Lock on, interact" },
  { column: 0, row: 6, keys: ["Pinch"], action: "Camera distance" },
];
const CONTROLS = IS_TOUCH ? TOUCH_CONTROLS : KEYBOARD_CONTROLS;

const ROW = IS_TOUCH ? 53 : 67;
/** From the left and the right edge of the screen. */
const LEFT = 712;
const RIGHT = 62;
const COLUMN_GAP = 38;
/** On a very wide screen the rest of it stays empty. */
const MAX_WIDTH = 554;
const KEYS_MARGIN = 13;
/** On a phone, from the left and from the top of the button that goes back. They are next to it or under it. */
const FROM_BUTTON = { x: 502, y: 92 };

function useLayout() {
  const { halfWidth, isPortrait } = useHalfSize();
  const pageLeft = usePageLeft();
  if (!IS_TOUCH) return { left: LEFT, top: CONTENT_TOP, width: (2 * halfWidth - LEFT - RIGHT - COLUMN_GAP) / 2 };
  const left = pageLeft + (isPortrait ? 0 : FROM_BUTTON.x);
  const right = isPortrait ? pageLeft : RIGHT;
  return { left, top: CONTENT_TOP + (isPortrait ? FROM_BUTTON.y : 0), width: 2 * halfWidth - left - right };
}

export default function ControlsScreen() {
  const layout = useLayout();
  const { left, top } = layout;
  const width = Math.min(layout.width, MAX_WIDTH);

  return (
    <Page name="controls" title="CONTROLS">
      {CONTROLS.map(({ column, row, keys, action }) => (
        <group
          key={action}
          position={[left + column * (width + COLUMN_GAP), -top - BUTTON_HEIGHT / 2 - row * ROW, 0]}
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
