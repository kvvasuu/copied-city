import type { Entity, TagTrait } from "koota";
import { world } from "../world";

/** Moves `tag` to `entity` from the one that has it, or only takes it away. */
export function moveTag(tag: TagTrait, entity: Entity | undefined) {
  const previous = world.queryFirst(tag);
  if (previous === entity) return;
  previous?.remove(tag);
  entity?.add(tag);
}
