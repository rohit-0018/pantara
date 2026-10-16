// The jobs behind one money figure (legacy/src/app/money/page.tsx, "the four positions, each with the rows behind it"): the heading
// names the figure and its count, the figure stands at the right in its hue, and each hold is a card whose left rule is the job's field.
import { fmtDate, type Fmt } from "@/core/when";
import Link from "next/link";
import { fmt } from "@/core/money";
import { FieldMark, StateMark, Money, Chip, Empty } from "@/ui/proto";
import type { HoldRow } from "../queries";
import type { FieldHue } from "../money-queries";

const LABEL: Record<string, string> = { pending: "Not funded", held: "Held", frozen: "Frozen by a dispute", released: "Released", split: "Split", refunded: "Refunded", cancelled: "Cancelled" };
const NO_FIELD: FieldHue["hue"] = { solid: "var(--color-line)", room: "var(--color-sunk)", deep: "var(--color-ink-2)" };

export function HoldList({ id, title, rows, tz, empty, fields = {}, sub, figure, tone, compact }: {
  id: string; title: string; rows: HoldRow[]; tz: Fmt | string; empty: string;
  fields?: Record<string, FieldHue>; sub?: string; figure?: Record<string, bigint>; tone?: { solid: string; deep: string }; compact?: boolean;
}) {
  const figs = Object.entries(figure ?? {}).filter(([, v]) => v !== 0n);
  return (
    <section id={id} className="grid gap-3 scroll-mt-20">
      <div className="flex items-end justify-between gap-3 flex-wrap pl-3" style={{ boxShadow: `inset 3px 0 0 ${tone?.solid ?? "var(--color-brand)"}` }}>
        <div className="grid gap-1 min-w-0">
          <h2 className={compact ? "font-display font-[800] text-[18px] tracking-[-0.03em]" : "font-display font-[800] text-[20px] md:text-[24px] tracking-[-0.035em] leading-[1.05]"}>{title} · {rows.length}</h2>
          {sub && <p className="text-[13px] text-ink-2">{sub}</p>}
        </div>
        {figs.length > 0 && <span className="flex gap-3 items-baseline flex-wrap">{figs.map(([c, v]) => <Money key={c} minor={v} currency={c} size={compact ? 18 : 26} weight={800} tone={tone?.deep} />)}</span>}
      </div>
      {rows.length === 0 ? <Empty title={empty} /> : (
        <div className={compact ? "grid gap-2.5" : "grid gap-2.5 md:grid-cols-2 xl:grid-cols-3 items-start"}>{rows.map((h) => {
          const f = fields[h.job_id];
          const hue = f?.hue ?? NO_FIELD;
          const status = h.releasePending ? "Release pending" : h.refundPending ? "Refund pending" : LABEL[h.state] ?? h.state;
          return (
            <article key={`${id}-${h.id}`} className="rounded-[20px] bg-surface p-4 grid gap-2 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${hue.solid}` }}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  {f && <FieldMark id={f.id} hue={f.hue} size={22} />}
                  <span className="font-mono text-[11.5px] text-ink-3">{h.code}</span>
                  <StateMark state={h.job_state} size="sm" />
                </div>
                <Money minor={h.amount} currency={h.currency} size={16} weight={800} />
              </div>
              <Link className="font-display font-[800] text-[16px] tracking-[-0.02em] leading-[1.15] hover:underline" href={`/jobs/${h.code}`}>{h.title}</Link>
              <div className="text-[12.5px] text-ink-2 leading-[1.4]">
                {h.iAmPayer ? <>to {h.payee_name ?? "the holder"}</> : <>from {h.payer_name}</>}{h.deadline && <> · due {fmtDate(h.deadline, tz)}</>}{h.held_at && <> · held since {fmtDate(h.held_at, tz)}</>}
                {!h.iAmPayer && h.payeeMinor !== null && h.payeeMinor !== h.amount && <> · {fmt(h.payeeMinor, h.currency)} to you after the fee</>}
              </div>
              <div><Chip className="!min-h-6 !px-2.5 !text-[11.5px]">{status}</Chip></div>
            </article>
          );
        })}</div>
      )}
    </section>
  );
}
