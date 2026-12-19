import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import Fade from "../world-ui/Fade";
import Label from "../world-ui/Label";
import { CREAM } from "../world-ui/theme";
import { BAR_HEIGHT } from "./screenEffects";
import { HUD_HEIGHT } from "./units";

/** What the player has to do, in the lower bar while the camera shows the tower. */
export default function TowerCaption() {
  const towerShot = useCameraStore((state) => state.towerShot);
  const paused = useStatusStore((state) => state.paused);

  return (
    <Fade visible={towerShot && !paused}>
      <Label
        size={34}
        letterSpacing={3}
        color={CREAM}
        position={[0, ((BAR_HEIGHT - 1) * HUD_HEIGHT) / 2, 0]}
        shadow
      >
        Defend the tower
      </Label>
    </Fade>
  );
}
