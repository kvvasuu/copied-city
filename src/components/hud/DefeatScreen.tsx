import { quitToMenu, startAtTower } from "../../game";
import { useStatusStore } from "../../stores/statusStore";
import Result from "./Result";
import Screen from "./Screen";
import useReady from "./useReady";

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
      <Result title="TOWER LOST" />
    </Screen>
  );
}
