import { fmtDate, fmtDateTime, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { recordFor } from "@/modules/records/queries";
import { PRoom, H, Label, Fig, Area } from "@/ui/proto";
import { RECORD_HUE } from "@/modules/records/ui/record/Hero";
import { EmptyState } from "@/ui/EmptyState";

const CAUSE: Record<string, string> = { "job.confirmed": "a job both sides confirmed", "job.paid": "a job settled", "identity.passed": "identity check passed", "licence.confirmed": "a licence confirmed", "record.changed": "the record changed", "job.handed_back": "a job handed back", "dispute.decided": "a dispute decided", "vouch.confirmed": "a vouch (no points)", "document.uploaded": "a document uploaded" };

export default async function History({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const actor = await viewer();
  const r = await recordFor(handle.toLowerCase(), actor);
  if (!r) notFound();
  const tz = actor?.settings ?? DEFAULT_FMT;
  const h = r.scoreHistory;
  const trend = [...h].reverse().map((x) => x.score);
  return (
    <div className="grid gap-8 pt-2 max-w-[880px] min-w-0">
      <PRoom tone="hue" hue={RECORD_HUE} className="grid gap-5">
        <Label>The score, row by row</Label>
        <h1 className="font-display font-[800] text-[32px] md:text-[44px] leading-[0.95] tracking-[-0.04em]">How the score moved</h1>
        <p className="text-[15px] leading-[1.45] max-w-[60ch]"><Link className="underline font-semibold" href={`/record/${r.company.handle}`}>{r.company.name}</Link> · every change names what caused it.</p>
        {r.score && h.length > 0 && (
          <div className="rounded-[20px] bg-surface p-5 grid gap-4 md:grid-cols-[auto_1fr] items-center text-ink">
            <div className="flex gap-6"><Fig value={r.score.value} label="now" size={40} /><Fig value={h.length} label={h.length === 1 ? "change" : "changes"} size={40} /></div>
            {trend.length > 1 ? <Area points={trend} height={80} hue={RECORD_HUE.solid} note={<><span>{fmtDate(h[h.length - 1]!.at, tz)}</span><span>{fmtDate(h[0]!.at, tz)}</span></>} /> : <p className="text-[13px] text-ink-2">One change so far, too few to draw a line.</p>}
          </div>
        )}
      </PRoom>
      {!r.score ? <p className="text-[13px] text-ink-2">The score is shown to {r.company.score_audience} only.</p> : h.length === 0 ? <EmptyState title="It has not moved yet" what="The first confirmed job, identity check or profile ground writes the first row." /> : (
        <section className="grid gap-3">
          <H sub="Identity, profile, delivery and paying are the four parts; the cause is the event that moved it.">Every change</H>
          <div className="rounded-[20px] bg-surface p-2 md:p-4 overflow-x-auto">
            <table className="w-full text-[13px] min-w-[560px]"><thead><tr className="text-left text-ink-3 text-[11.5px] uppercase tracking-[0.06em]"><th className="py-2 px-2">When</th><th className="px-2">Score</th><th className="px-2">Identity</th><th className="px-2">Profile</th><th className="px-2">Delivery</th><th className="px-2">Paying</th><th className="px-2">Cause</th></tr></thead>
              <tbody>{h.map((x, i) => <tr key={i} className="border-t border-line"><td className="py-2 px-2 whitespace-nowrap">{fmtDateTime(x.at, tz)}</td><td className="px-2 font-display font-[800] text-[16px]">{x.score}</td><td className="px-2 font-mono">{x.components.identity?.points}</td><td className="px-2 font-mono">{x.components.profile?.points}</td><td className="px-2 font-mono">{x.components.delivery?.points}</td><td className="px-2 font-mono">{x.components.paying?.points}</td><td className="px-2">{x.cause_name ? <>{CAUSE[x.cause_name] ?? x.cause_name}{r.viewerKind === "self" && (x.cause_data as { code?: string } | null)?.code && <> · <span className="font-mono text-[12.5px]">{(x.cause_data as { code?: string }).code}</span></>}</> : <span className="text-ink-3">recomputed</span>}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
