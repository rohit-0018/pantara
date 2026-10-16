// What a field pays, as a card per field (prototype legacy/src/app/consensus/[view] "prices"): the median large, the middle half,
// how long until somebody takes a job, and the jobs it was read from. A field under three settlements says it is too few to say.
import Link from "next/link";
import { Fig, Money, compact, FieldMark } from "@/ui/proto";
import type { stats } from "../queries";

type Row = Awaited<ReturnType<typeof stats>>[number] & { solid: string };

export function Figures({ rows, hrefFor, member, active }: { rows: Row[]; hrefFor: (field: string) => string; member: boolean; active?: string }) {
  return (
    <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3 items-start">
      {rows.map((r) => {
        const m = r.p50 !== null ? compact(r.p50, r.currency) : null;
        return (
          <article key={r.fieldId} className="rounded-[20px] bg-surface p-5 grid gap-4 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${r.solid}`, outline: active === r.fieldId ? `2px solid ${r.hue.deep}` : undefined }}>
            <div className="flex items-center justify-between gap-3">
              <Link href={hrefFor(r.fieldId)} className="hover:underline min-w-0"><FieldMark id={r.fieldId} name={r.fieldName} hue={{ ...r.hue, solid: r.solid }} withName /></Link>
              <span className="font-mono text-[11.5px] text-ink-3 shrink-0">{r.n} settled</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {m ? <Fig size={34} prefix={m.symbol} value={m.figure} unit={m.unit} label="middle (median)" sub={`from ${r.n} settled jobs`} />
                : <Fig size={34} value="—" label="middle (median)" sub="too few to say" />}
              <div className="grid gap-0.5 content-start">
                {r.p25 !== null && r.p75 !== null ? <span className="flex items-baseline gap-1"><Money minor={r.p25} currency={r.currency} size={17} /><span className="text-ink-3">to</span><Money minor={r.p75} currency={r.currency} size={17} /></span> : <span className="font-display font-[800] text-[20px]">—</span>}
                <span className="text-[12.5px] text-ink-2">spread (middle half)</span>
              </div>
              <div className="grid gap-0.5">
                <span className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">{r.hoursToAccept !== null ? <>{r.hoursToAccept}<span className="text-[13px] text-ink-3"> h</span></> : "—"}</span>
                <span className="text-[12.5px] text-ink-2">until somebody takes it</span>
                <span className="text-[11.5px] text-ink-3">{r.hoursToAccept === null ? "too few to say" : "median"}</span>
              </div>
              <div className="text-[12px] text-ink-3 self-end">{r.thin ? `too few to say (${r.n})` : <>sample: {r.sample.slice(0, 3).map((c) => <Link key={c} href={`/jobs/${c}`} className="font-mono text-[12px] hover:underline">{c} </Link>)}<Link className="underline" href={hrefFor(r.fieldId)}>open the jobs</Link></>}</div>
            </div>
            {member && r.p50 !== null && <Link className="text-[12.5px] font-semibold underline justify-self-start" href={`/jobs/new?price=${(Number(r.p50) / 100).toFixed(2)}&field=${r.fieldId}`}>Carry {m!.symbol}{m!.figure}{m!.unit} into a job</Link>}
          </article>
        );
      })}
    </div>
  );
}
