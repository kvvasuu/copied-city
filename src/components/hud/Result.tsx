import { useRecordStore } from "../../stores/recordStore";
import Label from "../world-ui/Label";
import { PAPER } from "../world-ui/theme";
import Title from "./Title";

/** How a run ended and how far the player got, with the title around the middle. */
export default function Result({ title }: { title: string }) {
  const { wave, best, beatenAt } = useRecordStore();

  return (
    <>
      <Title>{title}</Title>
      <Label size={34} letterSpacing={3} color={PAPER} position={[0, -92, 0]}>
        {`Wave ${wave}`}
      </Label>
      <Label size={24} letterSpacing={2} position={[0, -140, 0]}>
        {beatenAt > 0 ? "New record" : `Record: ${best}`}
      </Label>
    </>
  );
}
