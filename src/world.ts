import { createWorld } from "koota";
import { Wave } from "./enemies/traits";
import { Time } from "./time/traits";
import { trainingActions } from "./training/actions";
import { Training } from "./training/traits";
import { UpgradeLevels } from "./upgrades/traits";

export const world = createWorld();
world.add(Time, Training, UpgradeLevels, Wave);

trainingActions(world).reset();
