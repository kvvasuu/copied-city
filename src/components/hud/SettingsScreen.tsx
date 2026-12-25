import { IS_TOUCH } from "../../device";
import { NORMAL_VOLUME, useSettingsStore } from "../../stores/settingsStore";
import { toggleFullscreen, useFullscreen } from "./fullscreen";
import Page from "./Page";
import { MAX_LEVEL } from "./Slider";

/** The level that leaves the sensitivity as it is. */
const NORMAL_SENSITIVITY = MAX_LEVEL / 2;

const { setState } = useSettingsStore;
const onOff = (on: boolean) => (on ? "On" : "Off");

export default function SettingsScreen() {
  const { sensitivity, volume, shake, fpsCounter } = useSettingsStore();
  const fullscreen = useFullscreen();

  return (
    <Page
      name="settings"
      title="SETTINGS"
      wide
      buttons={[
        {
          text: IS_TOUCH ? "Sensitivity" : "Mouse sensitivity",
          hint: "Adjust how fast the camera follows the mouse.",
          slider: {
            level: Math.round(sensitivity * NORMAL_SENSITIVITY),
            normal: NORMAL_SENSITIVITY,
            onChange: (level) => setState({ sensitivity: Math.max(level, 1) / NORMAL_SENSITIVITY }),
          },
        },
        {
          text: "Volume",
          hint: "Adjust how loud the sounds are.",
          slider: {
            level: Math.round(volume * MAX_LEVEL),
            normal: NORMAL_VOLUME * MAX_LEVEL,
            onChange: (level) => setState({ volume: level / MAX_LEVEL }),
          },
        },
        {
          text: IS_TOUCH ? "Shake" : "Camera shake",
          hint: "Adjust how much hits and landings shake the camera.",
          slider: {
            level: Math.round(shake * MAX_LEVEL),
            normal: MAX_LEVEL,
            onChange: (level) => setState({ shake: level / MAX_LEVEL }),
          },
        },
        {
          text: "FPS counter",
          hint: "Show the number of frames per second during the game.",
          value: onOff(fpsCounter),
          onClick: () => setState({ fpsCounter: !fpsCounter }),
        },
        // An iPhone has none
        ...(document.fullscreenEnabled
          ? [
              {
                text: "Fullscreen",
                hint: "Play on the whole screen.",
                value: onOff(fullscreen),
                onClick: toggleFullscreen,
              },
            ]
          : []),
      ]}
    />
  );
}
