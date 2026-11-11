// Figure 6: the job's road, Open → Held → Delivered → Both ticked → Settled, with where it is now. A job that holds no
// funds ends at Both ticked; a job that left the road (withdrawn, expired, handed back, disputed) shows its state alone.
// The step it stands on is drawn as the state mark (the prototype's palette), so the hero carries the state's word once.
import { STATE_LABEL } from "../schema";
import { stateHue } from "@/ui/proto";
import { themedHue } from "@/ui/themed";

const ROAD = ["open", "accepted", "delivered", "confirmed", "paid"] as const;

/** `holdsFunds`: the road shows the money (Settled); `noHold`: the terms hold nothing. A job that holds money the reader is not shown
 *  (a stranger, 26 C-9) ends at Both ticked with no line: "no funds held" there contradicted terms that say a hold is made (27 R-2). */
export function StateStrip({ state, holdsFunds, noHold = !holdsFunds, className }: { state: string; holdsFunds: boolean; noHold?: boolean; className?: string }) {
  const road = holdsFunds ? ROAD : ROAD.slice(0, 4);
  const at = (road as readonly string[]).indexOf(state);
  if (at < 0) return null;
  return (
    <ol className={`flex items-center gap-1 flex-wrap text-[11.5px] ${className ?? "mt-3"}`} aria-label="Where this job is">
      {road.map((s, i) => {
        const h = themedHue(stateHue(s));
        return (
          <li key={s} className="flex items-center gap-1">
            <span aria-current={i === at ? "step" : undefined} title={h.means} className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full font-semibold whitespace-nowrap"
              style={i === at ? { background: h.room, color: h.deep, boxShadow: `inset 0 0 0 1.5px ${h.solid}` } : i < at ? { background: "light-dark(rgba(255,255,255,.55),rgba(255,255,255,.08))", color: "var(--room-ink-2, var(--color-ink-2))" } : { background: "transparent", color: "var(--room-ink-3, var(--color-ink-3))", boxShadow: "inset 0 0 0 1px var(--room-line, var(--color-line))" }}>
              {i <= at && <span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: i === at ? h.solid : "currentColor" }} />}
              {STATE_LABEL[s]}
            </span>
            {i < road.length - 1 && <span aria-hidden="true" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>→</span>}
          </li>
        );
      })}
      {noHold && <li className="ml-1" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>· no funds held: both ticks close it</li>}
    </ol>
  );
}
