import { useQueryFirst, useTrait } from "koota/react";
import { useEffect, useState } from "react";
import { Armored, HasDeflected } from "../../combat/traits";
import { afterSeconds } from "../../gameClock";
import { ROAD_START } from "../../guide/config";
import { Guide } from "../../guide/traits";
import { useRecordStore } from "../../stores/recordStore";
import { useStatusStore } from "../../stores/statusStore";
import { STAGES } from "../../training/config";
import { Training } from "../../training/traits";
import { world } from "../../world";
import Keys, { getKeysWidth } from "../world-ui/Keys";
import Label from "../world-ui/Label";
import Note from "../world-ui/Note";
import { CREAM } from "../world-ui/theme";

const HINTS = [
  { lesson: "move", keys: ["W", "A", "S", "D"], action: "Move" },
  { lesson: "follow", action: "Follow the light to the tower", width: 406 },
  { lesson: "shoot", keys: ["Left mouse"], action: "Shoot" },
  { lesson: "collect", action: "Drops repair the tower", width: 331 },
  { lesson: "lock", keys: ["Q"], action: "Lock on" },
  { lesson: "dash", keys: ["Shift"], action: "Dash into armor", width: 336 },
];

/**
 * What the training teaches now, until the player has done it. In a fight only how to break armor, once shots bounce
 * off it and the player has never done that.
 */
function useLesson() {
  const training = useTrait(world, Training);
  const armored = useQueryFirst(Armored, HasDeflected);
  const armorBroken = useRecordStore((state) => state.armorBroken);

  if (training && training.stage !== null) return training.learned ? undefined : STAGES[training.stage].lesson;
  return armored && !armorBroken ? "dash" : undefined;
}

/**
 * Next to the pod: how to move as a run starts on the road, then what the player has to learn. After that where to go,
 * for who has never got there.
 */
export default function Manual() {
  const [isStart, setStart] = useState(false);
  const towerReached = useRecordStore((state) => state.towerReached);
  const isLeaving = useTrait(world, Guide)!.goal === ROAD_START && !towerReached;
  const current = useLesson() ?? (isStart ? "move" : isLeaving ? "follow" : undefined);

  const gameStarted = useStatusStore((state) => state.gameStarted);
  const onRoad = useStatusStore((state) => state.gameStarted && state.start === "road");
  const playerHidden = useStatusStore((state) => state.playerHidden);

  useEffect(() => {
    if (!onRoad) return;
    const cancelShow = afterSeconds(1, () => setStart(true));
    const cancelHide = afterSeconds(6, () => setStart(false));
    return () => {
      cancelShow();
      cancelHide();
      setStart(false);
    };
  }, [onRoad]);

  return HINTS.map(({ lesson, keys, action, width }) => (
    <Note key={lesson} visible={lesson === current && gameStarted && !playerHidden} width={width}>
      {keys && <Keys keys={keys} />}
      <Label
        size={25}
        letterSpacing={1.5}
        color={CREAM}
        anchor="left"
        position={[keys ? getKeysWidth(keys) + 10 : 0, 0, 0]}
        shadow
      >
        {keys ? `: ${action}` : action}
      </Label>
    </Note>
  ));
}
