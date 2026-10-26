// A project's head on the dark ground (legacy/src/app/block/[id] "the band"): its field's hue down the left edge, code and state, its
// name and objective, who runs it, the five figures read from its rows (ready now, waiting, in hand, closed, worth), the chain of its
// jobs with the reader's own outlined, and only the doors that lead somewhere real.
import Link from "next/link";
import { Sums } from "@/ui/Approx";
import { ButtonLink } from "@/ui/prim";
import { PRoom } from "@/ui/proto";
import { stateWord } from "@/ui/labels";
import type { ProjectView } from "../project-queries";
import { Chain, ChainLegend } from "./chain";
import { Faced } from "@/ui/FaceName";

function Figure({ k, v, note }: { k: string; v: React.ReactNode; note: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 min-w-[96px]">
      <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-oink-2">{k}</span>
      <span className="font-display font-[800] text-[30px] md:text-[32px] tracking-[-0.035em] leading-[1.05] break-words">{v}</span>
      <span className="text-[11.5px] text-oink-2">{note}</span>
    </div>
  );
}

const has = (by: Record<string, bigint>) => Object.values(by).some((v) => v > 0n);

export function ProjectHero({ p }: { p: ProjectView }) {
  const mine = p.jobs.filter((j) => j.mine).length;
  const f = p.figures;
  const yours = p.jobs.find((j) => j.mine && !["confirmed", "paid"].includes(j.state));
  const ready = p.jobs.find((j) => j.derived === "open");
  // the field most of its jobs sit in: where more work like it is open
  const fields = new Map<string, number>(); for (const j of p.jobs) if (j.field_id) fields.set(j.field_id, (fields.get(j.field_id) ?? 0) + 1);
  const field = [...fields].sort((a, b) => b[1] - a[1])[0]?.[0];
  const hue = p.jobs[0]?.hue_solid ?? "var(--color-brand)";
  return (
    <PRoom tone="dark" lit className="relative overflow-hidden grid gap-6">
      <span aria-hidden className="absolute left-0 top-0 bottom-0 w-1.5" style={{ background: hue }} />
      <div className="grid gap-3 max-w-[720px] min-w-0 pl-2.5">
        <div className="flex gap-2.5 flex-wrap items-center text-[13px] text-oink-2">
          <span className="font-mono whitespace-nowrap">{p.code}</span>
          <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold text-oink" style={{ background: "color-mix(in srgb, var(--color-oink) 14%, transparent)" }}>{stateWord("project", p.state)}</span>
          <span>project · {f.total} job{f.total === 1 ? "" : "s"}{p.unseen > 0 && ` you can see, ${p.unseen} not visible to you`}</span>
        </div>
        <h1 className="font-display font-[800] text-[30px] md:text-[46px] leading-[1.02] tracking-[-0.04em] break-words">{p.title}</h1>
        {p.objective && <p className="text-[15px] leading-[1.5] text-oink-2 max-w-[62ch]">{p.objective}</p>}
        <div className="flex gap-2 items-center text-[13px]"><span className="text-oink-2">Run by</span><Link className="font-semibold underline text-oink" href={`/record/${p.company_handle}`}><Faced face={p.company_face} onDark>{p.company_name}</Faced></Link></div>
      </div>
      <div className="flex gap-x-8 gap-y-5 flex-wrap pl-2.5">
        <Figure k="Ready now" v={f.ready} note={f.ready ? "can be taken today" : "nothing free to start"} />
        <Figure k="Waiting" v={f.waiting} note="on an earlier job" />
        <Figure k="In hand" v={f.held} note="being worked on" />
        <Figure k="Closed" v={f.closed} note={`of ${f.total}${f.stopped ? ` · ${f.stopped} withdrawn or lapsed` : ""}`} />
        <Figure k="Worth" v={<Sums by={p.totals.cost} />} note={has(p.upfront) ? <><Sums by={p.upfront} /> of it up front</> : "nothing up front"} />
      </div>
      {p.jobs.length > 0 && (
        <div className="grid gap-2.5 pl-2.5">
          <Chain segments={p.jobs.map((j) => ({ code: j.code, title: j.title, link: j.link, mine: j.mine }))} height={12} />
          <ChainLegend counts={p.chain} mine={mine} />
          {has(p.totals.committed) && <span className="text-[12px] text-oink-2"><Sums by={p.totals.committed} /> committed (taken or further) · <Sums by={p.totals.remaining} /> still to be confirmed</span>}
        </div>
      )}
      {(yours || (ready && !p.isOwner) || !p.isOwner || field) && (
        <div className="flex gap-2.5 flex-wrap items-center pl-2.5">
          {yours ? <ButtonLink href={`/jobs/${yours.code}`}>Open your step {yours.code}</ButtonLink>
            : ready && !p.isOwner ? <ButtonLink href={`/jobs/${ready.code}`}>Look at {ready.code}, open now</ButtonLink> : null}
          {!p.isOwner && <ButtonLink href={`/record/${p.company_handle}`} tone="dark" className="border border-oline">Who is running it</ButtonLink>}
          {field && <ButtonLink href={`/market?field=${field}`} tone="dark" className="border border-oline">Open work in this field</ButtonLink>}
        </div>
      )}
    </PRoom>
  );
}
