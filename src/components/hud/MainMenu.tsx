import { startGame } from "../../game";
import { useStatusStore } from "../../stores/statusStore";
import useKeyPress from "../functional/useKeyPress";
import GithubButton from "./GithubButton";
import LogoLink from "./LogoLink";
import Screen from "./Screen";

const { setState } = useStatusStore;

export default function MainMenu() {
  const visible = useStatusStore((state) => state.sceneRendered && !state.gameStarted && !state.page);

  // `GameLoop` does it while the game is paused
  useKeyPress("Escape", () => setState({ page: null }));

  return (
    <Screen
      visible={visible}
      buttons={[
        { text: "Start", onClick: startGame },
        { text: "Controls", onClick: () => setState({ page: "controls" }) },
        { text: "Settings", onClick: () => setState({ page: "settings" }) },
      ]}
      corner={<GithubButton enabled={visible} />}
    >
      <LogoLink enabled={visible} />
    </Screen>
  );
}
