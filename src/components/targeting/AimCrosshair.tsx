import { useQueryFirst } from "koota/react";
import { IS_TOUCH } from "../../device";
import { useCameraStore } from "../../stores/cameraStore";
import { useStatusStore } from "../../stores/statusStore";
import { IsLocked } from "../../targeting/traits";
import Billboard from "../world-ui/Billboard";
import Crosshair from "../world-ui/Crosshair";
import Fade from "../world-ui/Fade";
import ScreenCenter from "../world-ui/ScreenCenter";

/**
 * The crosshair in the middle of the screen while the player zooms the camera, or shoots without a locked target. With
 * fingers nobody aims there.
 */
export default function AimCrosshair() {
  const controlsEnabled = useStatusStore((state) => state.controlsEnabled);
  const firing = useStatusStore((state) => state.firing);
  const zoomed = useCameraStore((state) => state.zoomed && !state.cinematicMode);
  const locked = useQueryFirst(IsLocked);

  return (
    <ScreenCenter>
      <Fade visible={(zoomed || (firing && !locked)) && controlsEnabled && !IS_TOUCH}>
        <Billboard screenSpace from={1.3}>
          <Crosshair />
        </Billboard>
      </Fade>
    </ScreenCenter>
  );
}
