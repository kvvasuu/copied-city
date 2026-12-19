import { system } from "koota";
import { useStatusStore } from "../stores/statusStore";
import { Time } from "../time/traits";
import { victoryActions } from "./actions";
import { CHARGE_TIME, FLARE_TIME, LEAVE_TIME, SCREEN_TIME } from "./config";
import { Victory } from "./traits";

/** Shows the tower that the player has saved, once the last wave is over. */
export const celebrate = system((world) => {
  const { stage, at, leftAt } = world.get(Victory)!;
  if (!stage || stage === "over") return;
  const { delta, elapsed } = world.get(Time)!;
  const since = elapsed - at;
  const isTime = (moment: number) => since >= moment && since - delta < moment;

  if (isTime(CHARGE_TIME)) victoryActions(world).charge();
  if (isTime(FLARE_TIME)) victoryActions(world).flare();
  // Over the running game, so that the camera keeps going around the tower
  if (isTime(SCREEN_TIME)) useStatusStore.setState({ page: "victory" });
  if (elapsed - leftAt >= LEAVE_TIME) victoryActions(world).finish();
});
