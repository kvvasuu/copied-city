import { quitToMenu, startAtTower } from "../../game";
import { useStatusStore } from "../../stores/statusStore";
import { victoryActions } from "../../victory/actions";
import { world } from "../../world";
import Result from "./Result";
import Screen from "./Screen";
import Strip from "./Strip";
import useReady from "./useReady";

/** Over the tower, which the camera goes around. */
const TITLE_Y = 345;
const STRIP = { width: 900, height: 250 };

/** After the last wave. The player can go on from there, for the record. */
export default function VictoryScreen() {
  const visible = useStatusStore((state) => state.page === "victory");
  const ready = useReady(visible);

  return (
    <Screen
      visible={visible}
      enabled={ready}
      buttons={[
        { text: "Keep going", onClick: () => victoryActions(world).keepGoing() },
        { text: "Again", onClick: startAtTower },
        { text: "Main menu", onClick: quitToMenu },
      ]}
    >
      <group position-y={TITLE_Y - 70}>
        <Strip {...STRIP} />
      </group>
      <group position-y={TITLE_Y}>
        <Result title="TOWER SAVED" />
      </group>
    </Screen>
  );
}
