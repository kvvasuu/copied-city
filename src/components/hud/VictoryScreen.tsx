import { quitToMenu, startAtTower } from "../../game";
import { useStatusStore } from "../../stores/statusStore";
import { victoryActions } from "../../victory/actions";
import { world } from "../../world";
import Result from "./Result";
import Screen from "./Screen";
import Strip from "./Strip";
import { useHalfSize } from "./units";
import useReady from "./useReady";

/** Over the tower, which the camera goes around, as a part of the way from the middle of the screen to its top. */
const TITLE_Y = 0.64;
const STRIP = { width: 900, height: 250 };

/** After the last wave. The player can go on from there, for the record. */
export default function VictoryScreen() {
  const visible = useStatusStore((state) => state.page === "victory");
  const ready = useReady(visible);
  const titleY = TITLE_Y * useHalfSize().halfHeight;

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
      <group position-y={titleY - 70}>
        <Strip {...STRIP} />
      </group>
      <group position-y={titleY}>
        <Result title="TOWER SAVED" />
      </group>
    </Screen>
  );
}
