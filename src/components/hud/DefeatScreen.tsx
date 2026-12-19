import { quitToMenu, startAtTower } from "../../game";
import { useRecordStore } from "../../stores/recordStore";
import { useStatusStore } from "../../stores/statusStore";
import Label from "../world-ui/Label";
import { PAPER } from "../world-ui/theme";
import Screen from "./Screen";
import Title from "./Title";
import useReady from "./useReady";

/** How far the player got, once the tower is lost. Over the veil of the pause. */
export default function DefeatScreen() {
  const visible = useStatusStore((state) => state.page === "defeat");
  const ready = useReady(visible);
  const { wave, best, beaten } = useRecordStore();

  return (
    <Screen
      visible={visible}
      enabled={ready}
      buttons={[
        { text: "Again", onClick: startAtTower },
        { text: "Main menu", onClick: quitToMenu },
      ]}
    >
      <Title>TOWER LOST</Title>
      <Label size={34} letterSpacing={3} color={PAPER} position={[0, -92, 0]}>
        {`Wave ${wave}`}
      </Label>
      <Label size={24} letterSpacing={2} position={[0, -140, 0]}>
        {beaten ? "New record" : `Record: ${best}`}
      </Label>
    </Screen>
  );
}
