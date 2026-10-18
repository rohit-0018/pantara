// A project's head on the dark ground: its code and state, its name and objective, who runs it, what it costs, what is
// committed and what remains, and the chain of its jobs with the reader's own outlined.
import Link from "next/link";
import { fmt } from "@/core/money";
import { PRoom, Label, Fig } from "@/ui/proto";
import { stateWord } from "@/ui/labels";
import type { ProjectView } from "../project-queries";
import { Chain, ChainLegend } from "./chain";

const sums = (by: Record<string, bigint>) => Object.entries(by).map(([c, v]) => fmt(v, c)).join(" · ") || "—";

export function ProjectHero({ p }: { p: ProjectView }) {
  const mine = p.jobs.filter((j) => j.mine).length;
  return (
    <PRoom tone="dark" lit className="grid gap-7">
      <div className="grid gap-3.5 max-w-[680px] min-w-0">
        <div className="flex gap-2 flex-wrap items-center text-[13px] text-oink-2">
          <span className="inline-flex items-center rounded-full bg-brand px-3 h-7 text-[12px] font-semibold text-ink">Project</span>
          <span className="font-mono whitespace-nowrap">{p.code}</span>
          <span className="pl-2.5 border-l border-oline">{stateWord("project", p.state)}</span>
        </div>
        <h1 className="font-display font-[800] text-[32px] md:text-[52px] leading-[0.95] tracking-[-0.04em]">{p.title}</h1>
        {p.objective && <p className="text-[15px] leading-[1.5] text-oink-2">{p.objective}</p>}
        <div className="flex gap-2.5 items-center"><Label tone="var(--color-oink-2)">Run by</Label><Link className="text-[13px] font-semibold underline text-oink" href={`/record/${p.company_handle}`}>{p.company_name}</Link></div>
      </div>
      <div className="grid sm:grid-cols-3 gap-6">
        <Fig value={sums(p.totals.cost)} label="Total cost" size={26} className="[&>span:first-child]:whitespace-normal" sub={<span className="text-oink-2">from {p.jobs.length} job{p.jobs.length === 1 ? "" : "s"}{p.unseen > 0 && ` you can see (${p.unseen} not visible to you)`}</span>} />
        <Fig value={sums(p.totals.committed)} label="Of it, committed (taken or further)" size={26} className="[&>span:first-child]:whitespace-normal" />
        <Fig value={sums(p.totals.remaining)} label="Of it, still to be confirmed" sub={<span className="text-oink-2">committed jobs count here until both sides tick them</span>} size={26} className="[&>span:first-child]:whitespace-normal" />
      </div>
      {p.jobs.length > 0 && (
        <div className="grid gap-2.5">
          <Chain segments={p.jobs.map((j) => ({ code: j.code, title: j.title, link: j.link, mine: j.mine }))} height={14} />
          <ChainLegend counts={p.chain} mine={mine} />
        </div>
      )}
    </PRoom>
  );
}
