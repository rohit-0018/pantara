// A project's page (2026-11-02, after Claude's project view): "Projects / name", the name and objective in the light, who runs it, a box
// that asks the Studio about it; beside, the five figures read from its rows and the chain of its jobs, and only the doors that lead somewhere.
import Link from "next/link";
import { Sums } from "@/ui/Approx";
import { stateWord } from "@/ui/labels";
import { Faced } from "@/ui/FaceName";
import { Tile } from "@/modules/agent/ui/projectParts";
import type { ProjectView } from "../project-queries";
import { Chain, ChainLegend } from "./chain";
import { AskStudio } from "./AskStudio";

const has = (by: Record<string, bigint>) => Object.values(by).some((v) => v > 0n);

export function ProjectHead({ p, canAsk }: { p: ProjectView; canAsk: boolean }) {
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-3 text-[13px]">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0 text-ink-3">
          <Link href="/projects" className="hover:text-ink">Projects</Link><span aria-hidden>/</span><span className="text-ink truncate">{p.title}</span>
        </nav>
        {p.isOwner && <Link href={`/studio?project=${p.id}`} className="ml-auto shrink-0 h-8 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center hover:border-ink/30">Open in the Studio</Link>}
      </div>
      <div className="flex items-start gap-3.5">
        <Tile id={p.id} label={p.title} size={44} />
        <div className="grid gap-1.5 min-w-0">
          <h1 className="font-display font-[800] text-[28px] md:text-[36px] leading-[1.05] tracking-[-0.035em] break-words">{p.title}</h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-3">
            <span className="font-mono">{p.code}</span><span aria-hidden>·</span>
            <span className="rounded-full bg-sunk px-2 py-0.5 text-[11.5px] font-semibold text-ink-2">{stateWord("project", p.state)}</span><span aria-hidden>·</span>
            <span>run by <Link className="font-semibold text-ink-2 hover:underline" href={`/record/${p.company_handle}`}><Faced face={p.company_face}>{p.company_name}</Faced></Link></span>
          </p>
        </div>
      </div>
      {p.objective && <p className="text-[15px] leading-[1.55] text-ink-2 max-w-[68ch]">{p.objective}</p>}
      {canAsk && <AskStudio projectId={p.id} title={p.title} />}
    </div>
  );
}

function Fig({ k, v, note }: { k: string; v: React.ReactNode; note: React.ReactNode }) {
  return (
    <div className="rounded-[12px] bg-sunk px-3 py-2.5 grid gap-0.5 min-w-0">
      <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3">{k}</span>
      <span className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-[1.1] break-words text-ink">{v}</span>
      <span className="text-[11px] text-ink-3">{note}</span>
    </div>
  );
}

/** The side card: how the project stands, from its rows. */
export function ProjectProgress({ p }: { p: ProjectView }) {
  const f = p.figures; const mine = p.jobs.filter((j) => j.mine).length;
  const yours = p.jobs.find((j) => j.mine && !["confirmed", "paid"].includes(j.state));
  const ready = p.jobs.find((j) => j.derived === "open");
  const fields = new Map<string, number>(); for (const j of p.jobs) if (j.field_id) fields.set(j.field_id, (fields.get(j.field_id) ?? 0) + 1);
  const field = [...fields].sort((a, b) => b[1] - a[1])[0]?.[0];
  return (
    <section aria-labelledby="pp-h" className="rounded-[18px] border border-line bg-surface p-4 grid gap-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="pp-h" className="text-[13.5px] font-semibold text-ink">Progress</h2>
        <span className="text-[12px] text-ink-3">{f.total} job{f.total === 1 ? "" : "s"}{p.unseen > 0 && `, ${p.unseen} not visible to you`}</span>
      </div>
      {p.jobs.length > 0 && <div className="grid gap-2"><Chain light height={8} segments={p.jobs.map((j) => ({ code: j.code, title: j.title, link: j.link, mine: j.mine }))} /><ChainLegend light counts={p.chain} mine={mine} /></div>}
      <div className="grid grid-cols-2 gap-2">
        <Fig k="Ready now" v={f.ready} note={f.ready ? "can be taken today" : "nothing free yet"} />
        <Fig k="Waiting" v={f.waiting} note="on an earlier job" />
        <Fig k="In hand" v={f.held} note="being worked on" />
        <Fig k="Closed" v={f.closed} note={`of ${f.total}${f.stopped ? ` · ${f.stopped} ended` : ""}`} />
      </div>
      <div className="rounded-[12px] bg-sunk px-3 py-2.5 grid gap-0.5">
        <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3">Worth</span>
        <span className="font-display font-[800] text-[22px] tracking-[-0.03em] text-ink"><Sums by={p.totals.cost} /></span>
        <span className="text-[11px] text-ink-3">{has(p.upfront) ? <><Sums by={p.upfront} /> of it up front</> : "nothing up front"}{has(p.totals.committed) && <> · <Sums by={p.totals.remaining} /> still to be confirmed</>}</span>
      </div>
      {(yours || (ready && !p.isOwner) || !p.isOwner || field) && (
        <div className="grid gap-1.5">
          {yours ? <Link href={`/jobs/${yours.code}`} className="h-9 rounded-full bg-ink text-paper text-[13px] font-semibold grid place-items-center hover:opacity-90">Open your step {yours.code}</Link>
            : ready && !p.isOwner ? <Link href={`/jobs/${ready.code}`} className="h-9 rounded-full bg-ink text-paper text-[13px] font-semibold grid place-items-center hover:opacity-90">Look at {ready.code}, open now</Link> : null}
          {!p.isOwner && <Link href={`/record/${p.company_handle}`} className="h-9 rounded-full border border-line text-[13px] font-semibold grid place-items-center hover:bg-sunk">Who is running it</Link>}
          {field && <Link href={`/market?field=${field}`} className="h-9 rounded-full border border-line text-[13px] font-semibold grid place-items-center hover:bg-sunk">Open work in this field</Link>}
        </div>
      )}
    </section>
  );
}
