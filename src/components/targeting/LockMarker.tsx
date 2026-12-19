import { useFrame } from "@react-three/fiber";
import type { Entity } from "koota";
import { useQueryFirst } from "koota/react";
import { useRef } from "react";
import type { Group } from "three";
import { Position } from "../../ecs/traits";
import { useStatusStore } from "../../stores/statusStore";
import { IsLockCandidate, IsLocked, Lockable } from "../../targeting/traits";
import Billboard from "../world-ui/Billboard";
import Crosshair from "../world-ui/Crosshair";
import Fade from "../world-ui/Fade";
import Ring from "../world-ui/Ring";

/** Moves `group` to the middle of `entity`, or leaves it where it was to disappear there. */
function follow(group: Group | null, entity: Entity | undefined) {
  if (!group || !entity?.isAlive()) return;
  const position = entity.get(Position);
  const lockable = entity.get(Lockable);
  if (!position || !lockable) return;
  group.position.copy(position).y += lockable.height / 2;
}

/** A ring on the target `Q` would lock on, and a crosshair on the locked one. */
export default function LockMarker() {
  const ring = useRef<Group>(null);
  const crosshair = useRef<Group>(null);
  const controlsEnabled = useStatusStore((state) => state.controlsEnabled);
  const locked = useQueryFirst(IsLocked);
  const candidate = useQueryFirst(IsLockCandidate);

  useFrame(() => {
    follow(ring.current, candidate);
    follow(crosshair.current, locked);
  });

  return (
    <>
      <group ref={ring}>
        <Fade visible={!!candidate && controlsEnabled}>
          <Billboard screenSpace>
            <Ring />
          </Billboard>
        </Fade>
      </group>

      <group ref={crosshair}>
        <Fade visible={!!locked && controlsEnabled}>
          <Billboard screenSpace from={1.8}>
            <Crosshair />
          </Billboard>
        </Fade>
      </group>
    </>
  );
}
