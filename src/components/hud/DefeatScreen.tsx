import { IS_TOUCH } from "../../device";
import { quitToMenu, startAtTower } from "../../game";
import { useStatusStore } from "../../stores/statusStore";
import Result from "./Result";
import Screen from "./Screen";
import useReady from "./useReady";

/** Of the title. On a phone it's higher, as the buttons reach the middle. */
const TITLE_Y = IS_TOUCH ? 80 : 0;

/** How far the player got, once the tower is lost. Over the veil of the pause. */
export default function DefeatScreen() {
  const visible = useStatusStore((state) => state.page === "defeat");
  const ready = useReady(visible);

  return (
    <Screen
      visible={visible}
      enabled={ready}
      buttons={[
        { text: "Again", onClick: startAtTower },
        { text: "Main menu", onClick: quitToMenu },
      ]}
    >
      <group position-y={TITLE_Y}>
        <Result title="TOWER LOST" />
      </group>
    </Screen>
  );
}
