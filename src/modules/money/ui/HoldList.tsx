import { fmtDate, type Fmt } from "@/core/when";
import Link from "next/link";
import { fmt } from "@/core/money";
import { Room, Card, Meta, Mono, Pill } from "@/ui/prim";
import type { HoldRow } from "../queries";
import { STATE_LABEL } from "@/modules/jobs/schema";

const LABEL: Record<string, string> = { pending: "Not funded", held: "Held", frozen: "Frozen by a dispute", released: "Released", split: "Split", refunded: "Refunded", cancelled: "Cancelled" };

export function HoldList({ id, title, rows, tz, empty }: { id: string; title: string; rows: HoldRow[]; tz: Fmt | string; empty: string }) {
  return (
    <Room id={id} as="section">
      <Meta>{title} · {rows.length}</Meta>
      {rows.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">{empty}</p> : (
        <div className="grid gap-2 mt-3">{rows.map((h) => (
          <Card key={`${id}-${h.id}`} tone="sunk" className="py-3 flex items-center justify-between gap-3 flex-wrap text-[13.5px]">
            <div className="min-w-0">
              <Mono>{h.code}</Mono> · <Link className="font-semibold hover:underline" href={`/jobs/${h.code}`}>{h.title}</Link>
              <div className="text-[12.5px] text-ink-3 mt-0.5">{h.iAmPayer ? <>to {h.payee_name ?? "the holder"}</> : <>from {h.payer_name}</>} · job {STATE_LABEL[h.job_state] ?? h.job_state}{h.deadline && <> · due {fmtDate(h.deadline, tz)}</>}{h.held_at && <> · held since {fmtDate(h.held_at, tz)}</>}</div>
            </div>
            <div className="text-right">
              <div className="font-semibold">{fmt(h.amount, h.currency)}{!h.iAmPayer && h.payeeMinor !== null && h.payeeMinor !== h.amount && <span className="text-ink-3 font-normal"> → {fmt(h.payeeMinor, h.currency)} after fee</span>}</div>
              <Pill>{h.releasePending ? "Release pending" : h.refundPending ? "Refund pending" : LABEL[h.state] ?? h.state}</Pill>
            </div>
          </Card>
        ))}</div>
      )}
    </Room>
  );
}
