import { system } from "koota";
import { Ray } from "three";
import { combatActions } from "../combat/actions";
import { Armored, HasDeflected, Hittable } from "../combat/traits";
import { Position } from "../ecs/traits";
import { playSound } from "../sound/sounds";
import { Time } from "../time/traits";
import { getUpgradeValue } from "../upgrades/values";
import { shootingActions } from "./actions";
import castHittables from "./castHittables";
import { SPEED } from "./config";
import { playerShots } from "./shots";

const ray = new Ray();

/**
 * Lets the shots hit what they got to since the last frame. They stop there, or go on once they are piercing. Off armor
 * they only bounce.
 */
export const landShots = system((world) => {
  const { delta, elapsed } = world.get(Time)!;
  const { count, starts, ways } = playerShots;
  const damage = getUpgradeValue(world, "damage");
  const piercing = getUpgradeValue(world, "piercing") > 0;

  for (let shot = 0; shot < count; shot++) {
    const firedAt = starts.getW(shot);
    const travelled = (elapsed - firedAt) * SPEED;
    const before = travelled - delta * SPEED;
    const end = ways.getW(shot);
    if (before >= end) continue;

    ray.origin.fromBufferAttribute(starts, shot);
    ray.direction.fromBufferAttribute(ways, shot);
    ray.recast(before);
    // In one frame a piercing shot can get to more than one
    do {
      const { entity, distance } = castHittables(world, ray, Math.min(travelled, end) - before, firedAt);
      if (!entity) break;
      if (entity.has(Armored)) {
        shootingActions(world).deflect(shot, before + distance, entity);
        entity.add(HasDeflected);
        break;
      }
      entity.get(Hittable)!.hitBy = firedAt;
      playSound("hit", entity.get(Position)!);
      combatActions(world).hit(entity, damage);
      if (!piercing) {
        // The shader draws the burst there
        ways.setW(shot, before + distance);
        ways.needsUpdate = true;
      }
    } while (piercing);
  }
});
