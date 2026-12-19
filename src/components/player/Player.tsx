import { KeyboardControls } from "@react-three/drei";
import { useStatusStore } from "../../stores/statusStore";
import CharacterController from "./CharacterController";
import DashRecharge from "./DashRecharge";
import Pod from "./Pod";

const keyboardMap = [
  { name: "forward", keys: ["ArrowUp", "KeyW"] },
  { name: "backward", keys: ["ArrowDown", "KeyS"] },
  { name: "leftward", keys: ["ArrowLeft", "KeyA"] },
  { name: "rightward", keys: ["ArrowRight", "KeyD"] },
  { name: "dash", keys: ["Shift"] },
  { name: "jump", keys: ["Space"] },
];

const emptyKeyboardMap: typeof keyboardMap = [];

export default function Player() {
  const controlsEnabled = useStatusStore((state) => state.controlsEnabled && !state.paused);
  const activeKeyboardMap = controlsEnabled ? keyboardMap : emptyKeyboardMap;

  return (
    <KeyboardControls map={activeKeyboardMap}>
      <CharacterController>
        <Pod />
        <DashRecharge />
      </CharacterController>
    </KeyboardControls>
  );
}
