import { useFrame } from "@react-three/fiber";
import { clamp, vec3, type Vec3 } from "math";
import { easing } from "math/time";
import { useState } from "react";
import { characterStatus } from "../../player/characterStatus";
import { useStatusStore } from "../../stores/statusStore";

/**
 * Speed lost in one physics step that counts as an impact, in m/s. Walking changes it by 0.6 at most, stepping off a
 * curb by 1.5 and the end of a dash by 2.2.
 */
const WALL_IMPACT = 3;
const LANDING_IMPACT = 2.5;
/** Speed lost in an impact of full strength, in m/s. */
const HARD_IMPACT = 17;

const velocity = vec3.create();
const lost = vec3.create();

/**
 * Calls `onImpact` when the player hits a wall or lands, with the velocity lost, which points into what was hit, and the
 * strength from 0 to 1.
 */
export default function useImpact(onImpact: (lost: Vec3, strength: number) => void) {
  const [previous] = useState(vec3.create);

  useFrame(
    () => {
      characterStatus.linvel.toArray(velocity);
      vec3.subtract(lost, previous, velocity);
      const vertical = lost[1];
      // Jumping and a dash in the air change the vertical speed as much
      const landed = !characterStatus.dashed && previous[1] < -LANDING_IMPACT && vertical < -LANDING_IMPACT;
      vec3.copy(previous, velocity);
      // Going back to the menu stops the player at once
      if (!useStatusStore.getState().gameStarted) return;

      lost[1] = 0;
      const hitWall = !characterStatus.dashed && vec3.length(lost) > WALL_IMPACT;
      if (!hitWall) vec3.zero(lost);
      if (landed) lost[1] = vertical;
      if (hitWall || landed) onImpact(lost, easing.sineOut(clamp(vec3.length(lost) / HARD_IMPACT, 0, 1)));
    },
    // In each step of the character controller
    { phase: "physics", after: "character" },
  );
}
