import { useQueryFirst, useTrait } from "koota/react";
import { Health, LastHit } from "../../../combat/traits";
import { IsTower } from "../../../tower/traits";
import { NEVER } from "../interactive/eventProgress";

/** When the tower lost the last of its life, in seconds of the game. `NEVER` while it has some. */
export default function useTowerLostAt() {
  const tower = useQueryFirst(IsTower);
  const health = useTrait(tower, Health);
  const lastHit = useTrait(tower, LastHit);
  return health?.value === 0 && lastHit ? lastHit.time : NEVER;
}
