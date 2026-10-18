// The closing pair: why the page sorts by deadline alone, and the standing that bounds how much you can have open.
import Link from "next/link";
import { Label, StackBar } from "@/ui/proto";
import type { WorkBoard } from "../../work-queries";

export function Closing({ s }: { s: WorkBoard["standing"] }) {
  const left = Math.max(0, s.openCap - s.openPosted);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-[20px] bg-surface p-6 grid gap-2 content-start">
        <Label>Why there is no grouping by field or price</Label>
        <p className="text-[13px] text-ink-2 leading-[1.55]">Sorted by deadline. The date is what a missed job costs you. A disputed job is stopped, not late, and a ticked one is owed, not late, so each has its own band.</p>
      </div>
      <div className="rounded-[20px] bg-surface p-6 grid gap-3 content-start">
        <Label>A cap on how many jobs you can have open</Label>
        <p className="text-[13px] text-ink-2 leading-[1.5]">{s.plan} lets you keep <b className="text-ink">{s.openCap}</b> posted jobs open at once. A bigger plan lifts it: see <Link href="/premium" className="underline">Plans</Link>.{/* no plan is called Premium (26 C-21) */}</p>
        <StackBar total={s.openCap} parts={[{ label: "Open now", value: Math.min(s.openPosted, s.openCap), hue: "var(--color-brand)" }, { label: "Room left", value: left, hue: "var(--color-line)" }]} />
        <p className="text-[11.5px] text-ink-3">You have <b className="text-ink-2">{s.confirmed}</b> confirmed {s.confirmed === 1 ? "delivery" : "deliveries"} on your record.</p>
      </div>
    </div>
  );
}
