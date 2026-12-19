import type { ReactNode } from "react";
import { registerCollider } from "../../collision/colliders";

/** Stops the player at the meshes of its children, hidden ones too. They have to stay where they mount. */
export default function StaticCollider({ children }: { children: ReactNode }) {
  return <group ref={registerCollider}>{children}</group>;
}
