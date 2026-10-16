// Frozen: holds a dispute has stopped. Nothing moves until an operator decides (legacy/src/components/Frozen.tsx).
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { H, Money, Empty } from "@/ui/proto";
import type { HoldRow } from "../../queries";

export function Frozen({ rows, tz }: { rows: HoldRow[]; tz: Fmt | string }) {
  return (
    <section className="grid gap-3 content-start">
      <H level={3}>Frozen</H>
      {rows.length === 0 ? <Empty title="Nothing is frozen">A hold freezes when the two sides disagree about the work, and stays put until an operator decides.</Empty> : rows.map((h) => (
        <div key={h.id} className="rounded-[20px] p-4 grid gap-2" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>
          <div className="flex items-center justify-between gap-3"><span className="font-mono text-[12px]">{h.code}</span><Money minor={h.amount} currency={h.currency} size={16} weight={800} tone="var(--color-disputed-deep)" /></div>
          <span className="text-[13px] font-semibold">{h.title}</span>
          <span className="text-[12.5px]">Frozen while an operator decides{h.held_at ? `; held since ${fmtDate(h.held_at, tz)}` : ""}. {h.iAmPayer ? `You paid it in for ${h.payee_name ?? "the holder"}.` : `${h.payer_name} paid it in for you.`}</span>
          <Link href={`/jobs/${h.code}`} className="justify-self-start rounded-full bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-ink hover:bg-paper">Open the dispute</Link>
        </div>
      ))}
    </section>
  );
}
