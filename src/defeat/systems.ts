import { system } from "koota";
import { LastHit } from "../combat/traits";
import { playerActions } from "../player/actions";
import { useStatusStore } from "../stores/statusStore";
import { Time } from "../time/traits";
import { getTower, isTowerLost } from "../tower/values";
import { wreckActions } from "../wreck/actions";
import { defeatActions } from "./actions";
import { BLAST_INTERVAL, BLASTS, BLASTS_TIME, COLLAPSE_TIME, END_TIME, LANDING_TIME, SHUTDOWN_TIME } from "./config";

/** Once the tower has no life left it falls apart, and then the run ends. */
export const endRun = system((world) => {
  if (!isTowerLost(world)) return;
  const { delta, elapsed } = world.get(Time)!;
  const since = elapsed - getTower(world).get(LastHit)!.time;
  const isTime = (moment: number) => since >= moment && since - delta < moment;

  if (isTime(0)) defeatActions(world).begin();
  for (let i = 0; i < BLASTS; i++) {
    if (isTime(BLASTS_TIME + i * BLAST_INTERVAL)) defeatActions(world).blastTower(i);
  }
  if (isTime(COLLAPSE_TIME)) defeatActions(world).collapse();
  if (isTime(LANDING_TIME)) defeatActions(world).land();
  if (isTime(SHUTDOWN_TIME)) {
    playerActions(world).shutDown();
    wreckActions(world).leave();
  }
  if (isTime(END_TIME)) useStatusStore.setState({ paused: true, page: "defeat" });
});
