import { useQuery } from "koota/react";
import { IsDrop, IsPickable } from "../../../items/traits";
import Drop, { DropPreload } from "./Drop";
import Upgrade from "./Upgrade";

export default function PickableItems() {
  const items = useQuery(IsPickable);

  return (
    <>
      {items.map((entity) =>
        entity.has(IsDrop) ? <Drop key={entity} entity={entity} /> : <Upgrade key={entity} entity={entity} />,
      )}
      <DropPreload />
    </>
  );
}
