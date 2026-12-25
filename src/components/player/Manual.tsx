import { useQueryFirst, useTrait } from "koota/react";
import { useEffect, useState } from "react";
import { Armored, HasDeflected } from "../../combat/traits";
import { IS_TOUCH } from "../../device";
import { afterSeconds } from "../../gameClock";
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

interface Hint {
  lesson: string;
  keys?: string[];
  action: string;
  width?: number;
}

const KEY_HINTS: Hint[] = [
  { lesson: "move", keys: ["W", "A", "S", "D"], action: "Move" },
  { lesson: "shoot", keys: ["Left mouse"], action: "Shoot" },
  { lesson: "lock", keys: ["Q"], action: "Lock on" },
  { lesson: "dash", keys: ["Shift"], action: "Dash into armor", width: 336 },
];
const TOUCH_HINTS: Hint[] = [
  { lesson: "move", keys: ["Left thumb"], action: "Move" },
  { lesson: "look", keys: ["Right thumb"], action: "Look around", width: 336 },
  { lesson: "shoot", action: "The pod shoots on its own", width: 380 },
  { lesson: "lock", keys: ["Tap"], action: "Lock on" },
  { lesson: "dash", keys: [">>"], action: "Dash into armor", width: 306 },
];
const HINTS: Hint[] = [
  ...(IS_TOUCH ? TOUCH_HINTS : KEY_HINTS),
  { lesson: "follow", action: "Follow the light to the tower", width: 406 },
  { lesson: "collect", action: "Drops repair the tower", width: 331 },
];

/** What a run on the road starts with, one after the other, and how long it shows each, in seconds. */
const START_LESSONS = IS_TOUCH ? ["move", "look"] : ["move"];
const START_DELAY = 1;
const START_TIME = 5;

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
 * Next to the pod: how to move as a run starts on the road, then what the player has to learn. After the training
 * where to go, for who has never got there.
 */
export default function Manual() {
  const [startLesson, setStartLesson] = useState<string>();
  const towerReached = useRecordStore((state) => state.towerReached);
  const { goal, trained } = useTrait(world, Guide)!;
  const isLeaving = trained && goal === 0 && !towerReached;
  const current = useLesson() ?? startLesson ?? (isLeaving ? "follow" : undefined);

  const gameStarted = useStatusStore((state) => state.gameStarted);
  const onRoad = useStatusStore((state) => state.gameStarted && state.start === "road");
  const playerHidden = useStatusStore((state) => state.playerHidden);

  useEffect(() => {
    if (!onRoad) return;
    const cancels = [...START_LESSONS, undefined].map((lesson, index) =>
      afterSeconds(START_DELAY + index * START_TIME, () => setStartLesson(lesson)),
    );
    return () => {
      cancels.forEach((cancel) => cancel());
      setStartLesson(undefined);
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
