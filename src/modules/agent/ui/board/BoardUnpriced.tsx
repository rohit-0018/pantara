import type { BoardData } from "@/core/agent/turns";
import { OpenJob } from "../CanvasJobs";

export function BoardUnpriced({ board, children, link = true }: { board: Pick<BoardData, "unpriced" | "state">; children?: React.ReactNode; /** off when this plan is not on the canvas */ link?: boolean }) {
  const { unpriced, state } = board;
  return (
    <div className="flex items-center justify-between gap-2 min-h-7">
      <p className="text-[12px] text-ink-3">{unpriced.length ? <>{unpriced.length} without a price{link && <> · <OpenJob seq={unpriced[0]!}>Price the rest</OpenJob></>}</> : state === "posted" ? "Posted" : "Every job has a price"}</p>
      {children}
    </div>
  );
}
