import { useTrait } from "koota/react";
import { useEffect, useState } from "react";
import { afterSeconds } from "../../gameClock";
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
  { lesson: "shoot", keys: ["Left mouse"], action: "Shoot" },
  { lesson: "collect", action: "Drops repair the tower", width: 331 },
  { lesson: "lock", keys: ["Q"], action: "Lock on" },
  { lesson: "dash", keys: ["Shift"], action: "Dash" },
];

/** What the training teaches now, until the player has done it. */
function useLesson() {
  const training = useTrait(world, Training);
  return training && training.stage !== null && !training.learned ? STAGES[training.stage].lesson : undefined;
}

/** Next to the pod: how to move as a run starts on the road, then what the training teaches. */
export default function Manual() {
  const [isStart, setStart] = useState(false);
  const current = useLesson() ?? (isStart ? "move" : undefined);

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
