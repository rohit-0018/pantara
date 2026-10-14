// Figure 6: the job's road, Open → Held → Delivered → Both ticked → Settled, with where it is now. A job that holds no
// funds ends at Both ticked; a job that left the road (withdrawn, expired, handed back, disputed) shows its state alone.
import { STATE_LABEL } from "../schema";

const ROAD = ["open", "accepted", "delivered", "confirmed", "paid"] as const;

export function StateStrip({ state, holdsFunds }: { state: string; holdsFunds: boolean }) {
  const road = holdsFunds ? ROAD : ROAD.slice(0, 4);
  const at = (road as readonly string[]).indexOf(state);
  if (at < 0) return null;
  return (
    <ol className="flex items-center gap-1 flex-wrap text-[12px] mt-3" aria-label="Where this job is">
      {road.map((s, i) => (
        <li key={s} className="flex items-center gap-1">
          <span aria-current={i === at ? "step" : undefined} className={`rounded-full px-2.5 py-0.5 ${i < at ? "bg-line text-ink-2" : i === at ? "bg-ink text-paper font-semibold" : "bg-sunk text-ink-3"}`}>{STATE_LABEL[s]}</span>
          {i < road.length - 1 && <span aria-hidden="true" className="text-ink-3">→</span>}
        </li>
      ))}
      {!holdsFunds && <li className="text-ink-3 ml-1">· no funds held: both ticks close it</li>}
    </ol>
  );
}
