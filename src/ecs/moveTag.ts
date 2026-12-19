import type { Entity, TagTrait, World } from "koota";

/** Moves `tag` to `entity` from the one that has it, or only takes it away. */
export function moveTag(world: World, tag: TagTrait, entity: Entity | undefined) {
  const previous = world.queryFirst(tag);
  if (previous === entity) return;
  previous?.remove(tag);
  entity?.add(tag);
}
