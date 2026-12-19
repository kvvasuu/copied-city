import { impulseField, ImpulseShapes } from "@pmndrs/klipp";
import { vec3 } from "math";
import { gameTime } from "../../gameClock";
import { characterStatus } from "../../player/characterStatus";
import useImpact from "../player/useImpact";

/** How far the hardest impact pushes the camera, in meters. */
const MAX_PUSH = 0.2;

impulseField.clock = () => gameTime.value;

/** Pushes the cameras with a `<Noise.ImpulseListener>` when the player hits a wall or lands. */
export default function ImpactImpulse() {
  useImpact((lost, strength) => {
    const direction = vec3.normalize(vec3.create(), lost);

    impulseField.generate({
      position: characterStatus.position.toArray(),
      direction: vec3.scale(direction, direction, MAX_PUSH),
      // In the shape and not in `direction`, so it scales the listener's `shake` too
      shape: (t) => strength * ImpulseShapes.bump(t),
      duration: 0.25,
    });
  });

  return null;
}
