import type { BoardData } from "@/core/agent/turns";

const PHASE_INK = ["opacity-30", "opacity-50", "opacity-75", "opacity-100"];

export function BoardPhases({ board }: { board: Pick<BoardData, "phases"> }) {
  const { phases } = board;
  if (!phases.some((x) => x.n > 0)) return null;
  return (
    <div role="group" className="grid gap-1.5" aria-label="Jobs by phase">
      <div className="flex h-2 rounded-full overflow-hidden bg-sunk gap-0.5" aria-hidden>
        {phases.map((x, i) => x.n > 0 && <span key={x.phase} className={`bg-ink ${PHASE_INK[i]}`} style={{ flexGrow: x.n }} />)}
      </div>
      <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-ink-3">
        {phases.map((x, i) => <span key={x.phase} className="inline-flex items-center gap-1.5 capitalize"><span aria-hidden className={`inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 bg-ink ${PHASE_INK[i]}`} />{x.phase} <b className="text-ink-2 font-semibold">{x.n}</b></span>)}
      </p>
    </div>
  );
}
