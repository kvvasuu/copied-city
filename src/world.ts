import { createWorld } from "koota";
import { Wave } from "./enemies/traits";
import { itemActions } from "./items/actions";
import { Energy } from "./player/traits";
import { Time } from "./time/traits";
import { trainingActions } from "./training/actions";
import { Training } from "./training/traits";
import { UpgradeLevels } from "./upgrades/traits";

export const world = createWorld();
world.add(Energy, Time, Training, UpgradeLevels, Wave);

itemActions(world).reset();
trainingActions(world).reset();
