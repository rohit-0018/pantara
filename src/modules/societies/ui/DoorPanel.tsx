// The door, for a company outside the room: what the door tests, how far off the reader is (the gauge's length is the gap), and
// the act when they clear it. A waiting or refused application is said instead of a second apply. A flat card; it turns green when you clear.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { Label, StackBar } from "@/ui/proto";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";

type Gate = { ok: true } | { ok: false; why: string };

export function DoorPanel({ s, gate }: { s: SocietyRoom; gate: Gate }) {
  const v = s.verdict;
  const g = v?.gauge;
  const clears = !!v?.clears;
  return (
    <section aria-label="The door" className="rounded-[22px] border p-5 md:p-6 grid gap-3.5" style={clears ? { background: "var(--color-verified-room)", color: "var(--color-verified-deep)", borderColor: "color-mix(in srgb, var(--color-verified) 35%, transparent)" } : { background: "var(--color-surface)", borderColor: "var(--color-line)" }}>
      <Label tone={clears ? "var(--color-verified-deep)" : undefined}>The door</Label>
      {s.myApplication?.state === "waiting" ? <span className="text-[15px] font-semibold">Your application is in the queue{s.full && <span className="block text-[13px] font-normal">{s.full}</span>}</span> : s.myApplication?.state === "refused" && !v?.refused ? <span className="text-[15px]">Refused: {(s.myApplication.reason ?? "no reason written").replace(/[.!?\s]+$/, "")}.</span> : null}
      {v && <span className="text-[15px] leading-[1.5]">{v.says}</span>}
      {g && (
        <div className="grid gap-1.5 max-w-[460px]">
          <StackBar height={12} legend={false} total={Math.max(g.needs, g.value, 1)} parts={[{ label: "you have", value: Math.min(g.value, g.needs), hue: clears ? "var(--color-verified)" : "var(--color-brand)" }, { label: "short", value: Math.max(0, g.needs - g.value), hue: "var(--color-line)" }]} />
          <span className="text-[12.5px]">You have {g.value}; it needs {g.needs}</span>
        </div>
      )}
      {v && s.myApplication?.state !== "waiting" && (clears && s.full
        ? <div className="rounded-[14px] bg-sunk p-4 grid gap-1 text-ink"><Label>Your plan is full</Label><span className="text-[13px] font-semibold">{s.full}</span><Link href="/premium" className="text-[13px] underline font-semibold w-fit">See the plans</Link></div>
        : clears
        ? <div><ActForm gate={gate} action={A.applyAction} submit={v.auto ? "Join" : "Apply"} tone="brand" follow={false}><input type="hidden" name="societyId" value={s.id} /></ActForm></div>
        : v.wouldPass && <div className="rounded-[14px] bg-sunk p-4 grid gap-1"><Label>What would pass</Label><span className="text-[13px] font-semibold text-ink">{v.wouldPass}</span></div>)}
    </section>
  );
}
