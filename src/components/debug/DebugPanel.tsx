import { createRef } from "react";
import { useStatusStore } from "../../stores/statusStore";

/** `DebugStats` writes to it. */
export const debugPanel = createRef<HTMLPreElement>();

export default function DebugPanel() {
  const debug = useStatusStore((state) => state.debug);
  if (!debug) return null;

  return <pre ref={debugPanel} className="debug-panel" />;
}
