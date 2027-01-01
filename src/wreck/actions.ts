import { createActions, type Entity } from "koota";
import { spring, spring3 } from "math/time";
import { Vector3 } from "three";
import { findPlace } from "../collision/colliders";
import { Position } from "../ecs/traits";
import { Interactable } from "../interaction/traits";
import { characterStatus } from "../player/characterStatus";
import { playSound } from "../sound/sounds";
import { useRecordStore } from "../stores/recordStore";
import { TOWER_POSITION } from "../tower/config";
import { Wave } from "../waves/traits";
import { isWaveOver } from "../waves/values";
import { LYING_HEIGHT, PLACE, REACH, SERIES } from "./config";
import { Awake, Wreck } from "./traits";

const tower = new Vector3(...TOWER_POSITION);
const place = new Vector3();

export const wreckActions = createActions((world) => ({
  /** Keeps the pod of a lost run for the next one, by the tower on the side where it was. */
  leave: () => {
    place.subVectors(characterStatus.position, tower).setY(0).clampLength(PLACE.min, PLACE.max).add(tower);
    const { x, y, z } = findPlace(place);
    useRecordStore.setState({ wreck: { wave: world.get(Wave)!.number, position: [x, y, z] } });
  },

  /** Puts the last lost pod where it lies, if there is one that the player hasn't woken up yet. */
  reset: () => {
    world.query(Wreck).destroy("all");
    const { wreck } = useRecordStore.getState();
    if (!wreck) return;
    const [x, ground, z] = wreck.position;
    const y = ground + LYING_HEIGHT;
    world.spawn(
      Interactable({ radius: REACH }),
      Position(new Vector3(x, y, z)),
      Wreck({
        wave: wreck.wave,
        ground,
        motion: spring3.create([x, y, z]),
        // To the tower that it has lost
        heading: spring.create(Math.atan2(tower.x - x, tower.z - z)),
        power: spring.create(),
      }),
    );
  },

  /** Lets it fight until the end of this wave, or of the next one if nothing is left of this one. Only once. */
  wake: (entity: Entity) => {
    const { number } = world.get(Wave)!;
    useRecordStore.setState({ wreck: null });
    entity.remove(Interactable);
    entity.add(Awake({ lastWave: isWaveOver(world) ? number + 1 : number, firesAt: 0, left: SERIES, target: undefined }));
    playSound("powerUp", entity.get(Position)!);
  },

  /** Lets it fall where it is. */
  sleep: (entity: Entity) => {
    const position = entity.get(Position)!;
    entity.remove(Awake);
    entity.get(Wreck)!.ground = findPlace(position).y;
    playSound("powerDown", position);
  },
}));
