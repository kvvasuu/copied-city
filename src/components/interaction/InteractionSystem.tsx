import { useKlipp } from "@pmndrs/klipp/react";
import { useFrame } from "@react-three/fiber";
import { interactionActions } from "../../interaction/actions";
import { updateFocus } from "../../interaction/systems";
import { world } from "../../world";
import useKeyPress from "../functional/useKeyPress";

export default function InteractionSystem() {
  const klipp = useKlipp();

  useFrame(() => updateFocus(world, klipp.obstacles), { fps: 5 });

  useKeyPress("KeyE", () => interactionActions(world).interact());

  return null;
}
