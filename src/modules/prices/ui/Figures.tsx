// What a field pays, as a card per field (prototype legacy/src/app/consensus/[view] "prices"): the median large, the middle half,
// how long until somebody takes a job, and the jobs it was read from. A field under three settlements is a small row with no price.
// 2026-11-25: the house's flat card (the surface with a hairline, the field's colour as its mark and the active field's ring, no tilt and
// no sheen), the two figures as tiles cut by a hairline, the jobs named by count and opened by the field (no codes), the carry as a pill.
import Link from "next/link";
import { Money, compact, FieldMark } from "@/ui/proto";
import { CountFigure } from "@/ui/motion";
import type { stats } from "../queries";
import { toDecimalString } from "@/core/money";
import { MonthSpark } from "@/ui/Charts";

type Row = Awaited<ReturnType<typeof stats>>[number] & { solid: string };

const takes = (h: number | null) => h === null ? null : h < 1 ? { v: "under 1", u: "h" } : h >= 48 ? { v: String(Math.round(h / 24)), u: "days" } : { v: String(h), u: "h" };

export function Figures({ rows, hrefFor, member, active, monthly }: { rows: Row[]; hrefFor: (field: string) => string; member: boolean; active?: string; monthly?: Record<string, number[]> }) {
  const thin = rows.filter((r) => r.thin);
  const full = rows.filter((r) => !r.thin);
  let k = 0;
  const step = () => ({ "--delay": `${120 + Math.min(k++, 11) * 40}ms` } as React.CSSProperties);
  return (
    <div className="grid gap-5">
      {full.length > 0 && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-stretch">
      {full.map((r) => {
        const m = r.p50 !== null ? compact(r.p50, r.currency) : null;
        const t = takes(r.hoursToAccept);
        const on = active === r.fieldId;
        return (
          <div key={r.fieldId} className="arrive mk-cardwrap h-full min-w-0" style={step()}>
          <article className="mk-card relative h-full rounded-[22px] bg-surface border border-line p-5 flex flex-col gap-4 min-w-0" style={{ "--row-hue": r.solid, boxShadow: on ? `0 0 0 2px ${r.hue.deep}` : undefined } as React.CSSProperties}>
            <div className="flex items-center justify-between gap-3">
              <Link href={hrefFor(r.fieldId)} className="min-w-0 hover:underline underline-offset-2"><FieldMark id={r.fieldId} name={r.fieldName} hue={{ ...r.hue, solid: r.solid }} withName /></Link>
              <span className="text-[12.5px] text-ink-3 shrink-0 flex items-center gap-2 tabular-nums">{monthly?.[r.fieldId]?.some((v) => v > 0) && <MonthSpark values={monthly[r.fieldId]!} hue={r.solid} label={`${r.fieldName}, jobs settled each month`} />}{r.n} settled</span>
            </div>
            <div className="grid grid-cols-2 gap-px rounded-[16px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
              <div className="grid gap-1 content-start bg-surface px-4 py-3.5 min-w-0">
                <span className="text-[12.5px] text-ink-3">Median</span>
                {m ? <span className="font-display font-[800] text-[30px] leading-none tracking-[-0.035em] text-ink whitespace-nowrap"><CountFigure text={`${m.symbol}${m.figure}${m.unit}`} /></span> : <span className="text-[15px] font-semibold text-ink-3">None yet</span>}
              </div>
              <div className="grid gap-1 content-start bg-surface px-4 py-3.5 min-w-0">
                <span className="text-[12.5px] text-ink-3">Until somebody takes it</span>
                {t ? <span className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] text-ink whitespace-nowrap">{t.v}<span className="text-[13px] font-semibold text-ink-3"> {t.u}</span></span> : <span className="text-[15px] font-semibold text-ink-3">None yet</span>}
                {t && <span className="text-[11.5px] text-ink-3">median</span>}
              </div>
            </div>
            {r.p25 !== null && r.p50 !== null && r.p75 !== null && <Middle p25={r.p25} p50={r.p50} p75={r.p75} currency={r.currency} hue={r.hue} solid={r.solid} />}
            <div className="mt-auto flex items-center justify-between gap-3 flex-wrap pt-4 border-t border-line">
              <Link href={hrefFor(r.fieldId)} className="group inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2 hover:text-ink">Read from {r.n} settled jobs<svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><path d="m9 6 6 6-6 6" /></svg></Link>
              {member && m && r.p50 !== null && (
                <Link href={`/jobs/new?price=${toDecimalString(r.p50)}&field=${r.fieldId}&currency=${r.currency}` /* the figure's currency travels with it (27 S-12) */}
                  className="group inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-sunk text-[12.5px] font-semibold text-ink transition-colors hover:bg-[color:var(--tint-brand)]">
                  Carry {m.symbol}{m.figure}{m.unit} into a job<svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </Link>
              )}
            </div>
          </article>
          </div>
        );
      })}
      </div>}
      {thin.length > 0 && (
        <div className="grid gap-2.5">
          <p className="text-[13.5px] text-ink-2"><b className="font-semibold text-ink">Too few to say yet:</b> no price, because there is no market. A field needs three settled jobs before it carries a figure.</p>
          <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] sm:grid-cols-2 xl:grid-cols-3">
            {thin.map((r) => (
              <li key={r.fieldId} className="bg-surface"><Link href={hrefFor(r.fieldId)} className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-sunk">
                <FieldMark id={r.fieldId} name={r.fieldName} hue={{ ...r.hue, solid: r.solid }} withName size={20} />
                <span className="flex items-center gap-2.5 shrink-0">
                  {/* how far the field is from a figure: three marks, one lit per settled job */}
                  <span aria-hidden className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="w-3 h-1.5 rounded-full" style={{ background: i < r.n ? r.solid : "var(--color-sunk)" }} />)}</span>
                  <span className="text-[12.5px] text-ink-3 tabular-nums">{r.n} of 3 settled</span>
                </span>
              </Link></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The middle half as a bar, the median a tick on it (pantara1 "Half land between"): the bar is the quartiles, nothing wider is claimed. */
function Middle({ p25, p50, p75, currency, hue, solid }: { p25: bigint; p50: bigint; p75: bigint; currency: string; hue: { room: string; deep: string }; solid: string }) {
  const at = p75 > p25 ? Number(((p50 - p25) * 1000n) / (p75 - p25)) / 10 : 50;
  return (
    <div className="grid gap-2">
      <div className="relative h-2.5 rounded-full" style={{ background: hue.room }} aria-hidden>
        <span className="absolute top-[-3px] bottom-[-3px] w-[3px] rounded-full -translate-x-1/2" style={{ left: `${at}%`, background: solid }} />
      </div>
      <span className="text-[12.5px] text-ink-2">Half land between <Money minor={p25} currency={currency} size={13} /> and <Money minor={p75} currency={currency} size={13} /></span>
    </div>
  );
}
