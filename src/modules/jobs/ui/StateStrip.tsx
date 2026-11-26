// Figure 6: the job's road, Open → Taken → Delivered → Both ticked → Settled, with where it is now. A job that holds no funds ends at Both
// ticked; a job that left the road (withdrawn, expired, handed back, disputed) shows its state alone. One track (2026-11-25: "make the stepper
// look better"): the steps behind it ticked in green and joined by a green line, the step it stands on in its state's own colours, the steps
// ahead numbered and quiet.
import { STATE_LABEL } from "../schema";
import { stateHue } from "@/ui/proto";

const ROAD = ["open", "accepted", "delivered", "confirmed", "paid"] as const;

/** `holdsFunds`: the road shows the money (Settled); `noHold`: the terms hold nothing. A job that holds money the reader is not shown
 *  (a stranger, 26 C-9) ends at Both ticked with no line: "no funds held" there contradicted terms that say a hold is made (27 R-2). */
export function StateStrip({ state, holdsFunds, noHold = !holdsFunds, className }: { state: string; holdsFunds: boolean; noHold?: boolean; className?: string }) {
  const road = holdsFunds ? ROAD : ROAD.slice(0, 4);
  const at = (road as readonly string[]).indexOf(state);
  if (at < 0) return null;
  return (
    <div className={`flex items-center gap-3 flex-wrap ${className ?? "mt-3"}`}>
      <ol className="inline-flex items-center flex-wrap gap-y-1.5 rounded-full bg-surface p-1 shadow-[0_0_0_1px_var(--color-line)]" aria-label="Where this job is">
        {road.map((s, i) => {
          const h = stateHue(s); const done = i < at; const now = i === at;
          return (
            <li key={s} className="flex items-center">
              {i > 0 && <span aria-hidden className="w-4 sm:w-6 h-[2px] rounded-full mx-0.5" style={{ background: i <= at ? "var(--color-verified)" : "var(--color-line)" }} />}
              <span aria-current={now ? "step" : undefined} title={h.means}
                className={`inline-flex items-center gap-1.5 h-8 pl-1 rounded-full text-[12.5px] font-semibold whitespace-nowrap ${now ? "pr-3" : "pr-2"}`}
                style={now ? { background: h.room, color: h.deep } : { color: done ? "var(--color-ink-2)" : "var(--color-ink-3)" }}>
                <span aria-hidden className="grid place-items-center size-6 rounded-full text-[11px] font-bold tabular-nums"
                  style={done ? { background: "var(--color-verified)", color: "#fff" } : now ? { background: h.solid, color: "#fff" } : { boxShadow: "inset 0 0 0 1.5px var(--color-line)" }}>
                  {done ? <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.6 6.3l2.2 2.2 4.6-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    : now ? <span className="size-2 rounded-full bg-white" /> : i + 1}
                </span>
                {STATE_LABEL[s]}
                {done && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {noHold && <span className="text-[12px] text-ink-3">· no funds held: both ticks close it</span>}
    </div>
  );
}
