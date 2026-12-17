import type { Metadata } from "next";
import { fmtDate, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { recordFor } from "@/modules/records/queries";
import { PRoom, H, Label, Area } from "@/ui/proto";
import { ScoreCard } from "@/ui/ScoreCard";
import { RECORD_HUE } from "@/modules/records/ui/record/Hero";
import { Moves, scoreParts } from "@/modules/records/ui/record/Score";
import { EmptyState } from "@/ui/EmptyState";
import { Faced } from "@/ui/FaceName";

/** Named for whose record it is (25 X-5). */
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  const r = await recordFor(handle.toLowerCase(), await viewer());
  return { title: r ? `History · ${r.company.name}` : "History" };
}

export default async function History({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const actor = await viewer();
  const r = await recordFor(handle.toLowerCase(), actor);
  if (!r) notFound();
  const tz = actor?.settings ?? DEFAULT_FMT;
  const h = r.scoreHistory;
  const trend = [...h].reverse().map((x) => x.score);
  const parts = r.score?.components ? scoreParts(r.score.components, r.company.kind).parts : [];
  return (
    <div className="grid gap-8 pt-2 min-w-0">{/* full width like the record it belongs to (26 V-34) */}
      <PRoom tone="hue" hue={RECORD_HUE} className="grid gap-6 md:grid-cols-[1fr_auto] items-center">
        <div className="grid gap-3 min-w-0">
          <Label>What moved the score</Label>
          <h1 className="font-display font-[800] text-[32px] md:text-[44px] leading-[0.95] tracking-[-0.04em]">How the score moved</h1>
          <p className="text-[15px] leading-[1.45] max-w-[60ch]"><Link className="underline font-semibold" href={`/record/${r.company.handle}`}><Faced face={r.company.face}>{r.company.name}</Faced></Link> · every change, by how much, which part and what caused it.</p>
          {trend.length > 1 && <div className="rounded-[20px] bg-surface p-4 text-ink"><Area points={trend} height={70} hue={RECORD_HUE.solid} labels={[...h].reverse().map((x) => fmtDate(x.at, tz))} note={<><span>{fmtDate(h[h.length - 1]!.at, tz)}</span><span>{fmtDate(h[0]!.at, tz)}</span></>} /></div>}
        </div>
        {r.score && <ScoreCard value={r.score.value} size="lg" label="Trust Score now" sub={`out of 100 · ${h.length} ${h.length === 1 ? "change" : "changes"}`} />}
      </PRoom>
      {!r.score ? <p className="text-[13px] text-ink-2">The score is shown to {r.company.score_audience} only.</p> : !r.score.components ? <p className="text-[13px] text-ink-2">{r.company.name} shows its score, {r.score.value} out of 100, but not how it is made or what moved it.</p> : h.length === 0 ? <EmptyState title="It has not moved yet" what="The first confirmed job, official check or confirmed line writes the first change." next={{ label: "Back to the record", href: `/record/${r.company.handle}` }} /> : (
        <>
          <section className="grid gap-3">
            <H sub={<>The parts today. <Link className="underline" href={`/record/${r.company.handle}#score`}>How each is earned</Link></>}>Where it stands</H>
            <div className={parts.length > 4 ? "grid grid-cols-2 md:grid-cols-5 gap-2" : "grid grid-cols-2 md:grid-cols-4 gap-2"}>
              {parts.map((p) => <div key={p.key} className="rounded-[16px] bg-surface p-4 grid gap-1" style={{ boxShadow: `inset 3px 0 0 ${p.hue}` }}><span className="font-display font-[800] text-[22px] leading-none">{p.pts}<span className="text-[13px] text-ink-3"> of {p.key === "conduct" ? `at most −${p.of}` : p.of}</span></span><span className="text-[12.5px] text-ink-2">{p.name}</span></div>)}
            </div>
          </section>
          <section className="grid gap-3">
            <H sub="Newest first. A vouch never adds a point.">Every change</H>
            <Moves r={r} tz={tz} />
          </section>
        </>
      )}
    </div>
  );
}
