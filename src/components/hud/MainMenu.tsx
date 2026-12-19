import { startAtTower, startGame } from "../../game";
import { useRecordStore } from "../../stores/recordStore";
import { useStatusStore } from "../../stores/statusStore";
import useKeyPress from "../functional/useKeyPress";
import GithubButton from "./GithubButton";
import LogoLink from "./LogoLink";
import Screen from "./Screen";

const { setState } = useStatusStore;

export default function MainMenu() {
  const towerReached = useRecordStore((state) => state.towerReached);
  const visible = useStatusStore((state) => state.sceneRendered && !state.gameStarted && !state.page);

  // Once the game has started, `Escape` is up to `GameLoop`
  useKeyPress("Escape", () => {
    if (!useStatusStore.getState().gameStarted) setState({ page: null });
  });

  return (
    <Screen
      visible={visible}
      buttons={[
        { text: "New game", onClick: startGame },
        ...(towerReached ? [{ text: "Quick start", onClick: startAtTower }] : []),
        { text: "Controls", onClick: () => setState({ page: "controls" }) },
        { text: "Settings", onClick: () => setState({ page: "settings" }) },
      ]}
      corner={<GithubButton enabled={visible} />}
    >
      <LogoLink enabled={visible} />
    </Screen>
  );
}
