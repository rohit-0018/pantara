// What a field pays, as a card per field (prototype legacy/src/app/consensus/[view] "prices"). 2026-12-08, in the Money and Societies
// cards' look: the field at the head with its months, the median largest with the jobs it was read from, the middle half as a bar, how
// long until a job is taken, and the one act (carry the median into a job). A field under three settlements is a short row with no price.
import Link from "next/link";
import { compact, FieldMark, Fig, Money } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { CountFigure, Reveal } from "@/ui/motion";
import { MonthSpark } from "@/ui/Charts";
import { toDecimalString } from "@/core/money";
import type { stats } from "../queries";
import { CARD, COUNT, SIDE_H } from "./type";
import "./prices.css";

type Row = Awaited<ReturnType<typeof stats>>[number] & { solid: string };

const takes = (h: number | null) => h === null ? null : h < 1 ? "under 1 h" : h >= 48 ? `${Math.round(h / 24)} days` : `${h} h`;
const GRID = "grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] items-stretch";

export function Figures({ rows, hrefFor, member, active, monthly }: { rows: Row[]; hrefFor: (field: string) => string; member: boolean; active?: string; monthly?: Record<string, number[]> }) {
  const thin = rows.filter((r) => r.thin);
  const full = rows.filter((r) => !r.thin);
  let k = 0;
  const step = () => ({ "--delay": `${80 + Math.min(k++, 11) * 40}ms` } as React.CSSProperties);
  return (
    <div className="grid gap-6 min-w-0">
      {full.length > 0 && <ul className={GRID}>
        {full.map((r) => {
          const m = r.p50 !== null ? compact(r.p50, r.currency) : null;
          const t = takes(r.hoursToAccept);
          const spark = monthly?.[r.fieldId];
          return (
            <li key={r.fieldId} className="arrive grid min-w-0" style={step()}>
              <article aria-label={r.fieldName} data-on={active === r.fieldId || undefined} className={`${CARD} h-full grid-rows-[auto_auto_1fr_auto]`} style={{ "--pr-on": r.hue.deep } as React.CSSProperties}>
                <header className="flex items-center justify-between gap-3 min-w-0">
                  <Link href={hrefFor(r.fieldId)} className="min-w-0 hover:underline underline-offset-2"><FieldMark id={r.fieldId} name={r.fieldName} hue={{ ...r.hue, solid: r.solid }} withName /></Link>
                  {spark?.some((v) => v > 0) && <MonthSpark values={spark} hue={r.solid} label={`${r.fieldName}, jobs settled each month`} />}
                </header>
                {m && r.p50 !== null
                  ? <Fig size={32} prefix={m.symbol} value={<CountFigure text={m.figure} />} unit={m.unit} money={{ minor: r.p50, currency: r.currency }}
                      sub={<Link href={hrefFor(r.fieldId)} className="hover:underline underline-offset-2">Read from {r.n} settled jobs</Link>} />
                  : <Fig size={32} value="None" tone="var(--color-ink-3)" sub="too few to say" />}
                <dl className="grid gap-2 content-start text-[13.5px]">
                  {r.p25 !== null && r.p50 !== null && r.p75 !== null && (
                    <div className="grid gap-2">
                      <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-2">Middle half</dt><dd className="font-semibold text-ink tabular-nums whitespace-nowrap"><Money minor={r.p25} currency={r.currency} size={13.5} weight={600} /> to <Money minor={r.p75} currency={r.currency} size={13.5} weight={600} /></dd></div>
                      <Middle p25={r.p25} p50={r.p50} p75={r.p75} hue={r.hue} solid={r.solid} />
                    </div>
                  )}
                  <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-2">Until taken</dt><dd className={`font-semibold tabular-nums ${t ? "text-ink" : "text-ink-3"}`}>{t ?? "None yet"}</dd></div>
                </dl>
                {member && m && r.p50 !== null && (
                  <footer className="flex items-center gap-2 pt-3 border-t border-line">
                    <ButtonLink href={`/jobs/new?price=${toDecimalString(r.p50)}&field=${r.fieldId}&currency=${r.currency}` /* the figure's currency travels with it (27 S-12) */} tone="line" size="sm">
                      Carry {m.symbol}{m.figure}{m.unit} into a job
                    </ButtonLink>
                  </footer>
                )}
              </article>
            </li>
          );
        })}
      </ul>}
      {thin.length > 0 && (
        <div className="grid gap-3 min-w-0">
          <h3 className={SIDE_H}>Too few to say <span className={COUNT}>{thin.length}</span></h3>
          <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] sm:grid-cols-2">
            {thin.map((r) => (
              <li key={r.fieldId} className="bg-surface min-w-0"><Link href={hrefFor(r.fieldId)} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
                <FieldMark id={r.fieldId} name={r.fieldName} hue={{ ...r.hue, solid: r.solid }} withName size={22} />
                <span className="flex items-center gap-2.5 shrink-0">
                  {/* how far the field is from a figure: three marks, one lit per settled job */}
                  <span aria-hidden className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className={`w-3 h-1.5 rounded-full ${i < r.n ? "pr-draw" : ""}`} style={{ background: i < r.n ? r.solid : "var(--color-sunk)", "--d": `${160 + i * 60}ms` } as React.CSSProperties} />)}</span>
                  <span className="text-[12.5px] text-ink-2 tabular-nums">{r.n} of 3 settled</span>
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
function Middle({ p25, p50, p75, hue, solid }: { p25: bigint; p50: bigint; p75: bigint; hue: { room: string; deep: string }; solid: string }) {
  const at = p75 > p25 ? Number(((p50 - p25) * 1000n) / (p75 - p25)) / 10 : 50;
  return (
    // the bar grows from its low end once the card is seen, then the median's tick pops onto it (ui/motion Reveal)
    <Reveal className="relative h-2" aria-hidden>
      <span className="grow-x absolute inset-0 rounded-full" style={{ background: hue.room }} />
      <span className="absolute top-[-3px] bottom-[-3px] -translate-x-1/2" style={{ left: `${at}%` }}><span className="pop block w-[3px] h-full rounded-full" style={{ background: solid, "--i": 8 } as React.CSSProperties} /></span>
    </Reveal>
  );
}
