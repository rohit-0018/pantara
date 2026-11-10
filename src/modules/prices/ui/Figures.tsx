// What a field pays, as a card per field (prototype legacy/src/app/consensus/[view] "prices"): the median large, the middle half,
// how long until somebody takes a job, and the jobs it was read from. A field under three settlements is a small card with no price.
import Link from "next/link";
import { Tilt } from "@/ui/fx/Tilt";
import "./prices.css";
import { Fig, Money, compact, FieldMark } from "@/ui/proto";
import type { stats } from "../queries";
import { toDecimalString } from "@/core/money";
import { MonthSpark } from "@/ui/Charts";

type Row = Awaited<ReturnType<typeof stats>>[number] & { solid: string };

export function Figures({ rows, hrefFor, member, active, monthly }: { rows: Row[]; hrefFor: (field: string) => string; member: boolean; active?: string; monthly?: Record<string, number[]> }) {
  const thin = rows.filter((r) => r.thin);
  const full = rows.filter((r) => !r.thin);
  return (
    <div className="grid gap-3.5">
      {full.length > 0 && <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3 items-start">
      {full.map((r) => {
        const m = r.p50 !== null ? compact(r.p50, r.currency) : null;
        return (
          <Tilt key={r.fieldId} max={5} className="px-card min-w-0"><article className="px-card-lift relative rounded-[20px] bg-surface p-5 grid gap-4 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${r.solid}, var(--lift-1)`, outline: active === r.fieldId ? `2px solid ${r.hue.deep}` : undefined }}>
            <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
            <div className="flex items-center justify-between gap-3">
              <Link href={hrefFor(r.fieldId)} className="hover:underline min-w-0"><FieldMark id={r.fieldId} name={r.fieldName} hue={{ ...r.hue, solid: r.solid }} withName /></Link>
              <span className="font-mono text-[11.5px] text-ink-3 shrink-0 flex items-center gap-2">{monthly?.[r.fieldId]?.some((v) => v > 0) && <MonthSpark values={monthly[r.fieldId]!} hue={r.solid} label={`${r.fieldName}, jobs settled each month`} />}{r.n} settled</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {m ? <Fig size={34} prefix={m.symbol} value={m.figure} unit={m.unit} label="middle (median)" money={{ minor: r.p50!, currency: r.currency }} sub={`from ${r.n} settled jobs`} />
                : null}
              <div className="grid gap-0.5">
                <span className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">{r.hoursToAccept !== null ? <>{r.hoursToAccept < 1 ? "under 1" : r.hoursToAccept >= 48 ? Math.round(r.hoursToAccept / 24) : r.hoursToAccept}<span className="text-[13px] text-ink-3">{r.hoursToAccept >= 48 ? " days" : " h"}</span></> : "—"}</span>
                <span className="text-[12.5px] text-ink-2">until somebody takes it</span>
                {r.hoursToAccept !== null && <span className="text-[11.5px] text-ink-3">median</span>}
              </div>
              {r.p25 !== null && r.p50 !== null && r.p75 !== null && <Middle p25={r.p25} p50={r.p50} p75={r.p75} currency={r.currency} hue={r.hue} solid={r.solid} />}
              <div className="text-[12px] text-ink-3 self-end col-span-2">{<>sample: {r.sample.slice(0, 3).map((c) => <span key={c}><Link href={`/jobs/${c}`} className="font-mono text-[12px] hover:underline whitespace-nowrap">{c}</Link> </span>)}<Link className="underline" href={hrefFor(r.fieldId)}>open the jobs</Link></>}</div>
            </div>
            {member && r.p50 !== null && <Link className="text-[12.5px] font-semibold underline justify-self-start" href={`/jobs/new?price=${toDecimalString(r.p50)}&field=${r.fieldId}&currency=${r.currency}` /* the figure's currency travels with it (27 S-12) */}>Carry {m!.symbol}{m!.figure}{m!.unit} into a job</Link>}
          </article></Tilt>
        );
      })}
      </div>}
      {thin.length > 0 && (
        <div className="grid gap-2">
          <p className="text-[13.5px] text-ink-2"><b className="text-ink">Too few to say yet:</b> no price, because there is no market. A field needs three settled jobs before it carries a figure.</p>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {thin.map((r) => (
              <li key={r.fieldId}><Link href={hrefFor(r.fieldId)} className="rounded-[16px] bg-sunk px-4 py-3 flex items-center justify-between gap-3 hover:bg-line">
                <FieldMark id={r.fieldId} name={r.fieldName} hue={{ ...r.hue, solid: r.solid }} withName size={20} />
                <span className="text-[12.5px] text-ink-3 shrink-0">{r.n} of 3 settled</span>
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
    <div className="grid gap-1.5 col-span-2">
      <div className="relative h-2.5 rounded-full" style={{ background: hue.room }} aria-hidden>
        <span className="absolute top-[-3px] bottom-[-3px] w-[3px] rounded-full -translate-x-1/2" style={{ left: `${at}%`, background: solid }} />
      </div>
      <span className="text-[12.5px] text-ink-2">Half land between <Money minor={p25} currency={currency} size={13} /> and <Money minor={p75} currency={currency} size={13} /></span>
    </div>
  );
}
