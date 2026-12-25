import { IS_TOUCH } from "../../device";
import { quitToMenu } from "../../game";
import { useStatusStore } from "../../stores/statusStore";
import Fade from "../world-ui/Fade";
import Keys from "../world-ui/Keys";
import Label from "../world-ui/Label";
import { BROWN, PAPER } from "../world-ui/theme";
import ConfirmScreen from "./ConfirmScreen";
import CornerButton from "./CornerButton";
import Screen from "./Screen";
import Title from "./Title";
import { useHalfSize } from "./units";
import UpgradeList from "./UpgradeList";
import Veil from "./Veil";

const { setState } = useStatusStore;
const resume = () => setState({ paused: false });

/** On a phone, from the top of the screen. The middle is for the buttons. */
const TITLE_TOP = 92;

/** `GameLoop` handles the key. */
export default function PauseScreen() {
  const paused = useStatusStore((state) => state.paused);
  const page = useStatusStore((state) => state.page);
  const { halfHeight } = useHalfSize();
  const visible = paused && !page;

  return (
    <>
      {/* Stays under the pages while they fade */}
      <Fade visible={paused && page !== "upgrade"}>
        <Veil color="#2b2722" strength={0.55} />
      </Fade>

      <Screen
        visible={visible}
        buttons={[
          ...(IS_TOUCH ? [{ text: "Continue", onClick: resume }] : []),
          { text: "Controls", onClick: () => setState({ page: "controls" }) },
          { text: "Settings", onClick: () => setState({ page: "settings" }) },
          { text: "Main menu", onClick: () => setState({ page: "quit" }) },
        ]}
        corner={
          !IS_TOUCH && (
            <CornerButton width={154} color={BROWN} enabled={visible} onClick={resume}>
              <group position-x={-63}>
                <Keys keys={["Esc"]} />
              </group>
              <Label size={26} letterSpacing={1.5} color={PAPER} anchor="left" position={[-3, 0, 0]}>
                Back
              </Label>
            </CornerButton>
          )
        }
        aside={<UpgradeList />}
      >
        <group position-y={IS_TOUCH ? halfHeight - TITLE_TOP : 0}>
          <Title>PAUSED</Title>
        </group>
      </Screen>

      <ConfirmScreen
        visible={page === "quit"}
        message={["Progress will be lost.", "Return to the menu?"]}
        onYes={quitToMenu}
        onNo={() => setState({ page: null })}
      />
    </>
  );
}
