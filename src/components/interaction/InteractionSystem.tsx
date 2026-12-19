import { useKlipp } from "@pmndrs/klipp/react";
import { useFrame } from "@react-three/fiber";
import useKeyPress from "../functional/useKeyPress";
import { interactWithFocused, updateFocus } from "./interactions";

export default function InteractionSystem() {
  const klipp = useKlipp();

  useFrame(() => updateFocus(klipp.obstacles), { fps: 5 });

  useKeyPress("KeyE", interactWithFocused);

  return null;
}
