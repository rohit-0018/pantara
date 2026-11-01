// A project as the prototype's block: the dark object on a paper wall, its field's hue down the left edge, the chain of its jobs,
// and what it carries. A project is not a bigger job, so it is not a bigger card; it is a different ground.
import { Sums } from "@/ui/Approx";
import Link from "next/link";
import type { Block } from "../project-queries";
import { Chain } from "./chain";
import { Faced } from "@/ui/FaceName";

export function BlockCard({ b }: { b: Block }) {
  const cost = Object.entries(b.cost);
  const pct = b.total ? Math.round((b.done / b.total) * 100) : 0;
  return (
    // mk-card mk-rule: the field's rule and the hover ring compose in the stylesheet (an inline box-shadow would block the ring)
    <Link href={`/projects/${b.code}`} className="mk-card mk-rule rounded-[20px] bg-brand-deep text-oink p-5 grid gap-3.5 content-between hover:bg-brand-deep2 transition-colors min-w-0 h-full" style={{ "--row-hue": b.hue } as React.CSSProperties}>
      <span className="grid gap-2 pl-2 min-w-0">
        <span className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-[11.5px] text-oink-2 whitespace-nowrap">{b.code}</span>
          <span className="rounded-full bg-brand-deep2 px-2 py-0.5 text-[11.5px] font-semibold">{b.total} job{b.total === 1 ? "" : "s"}</span>
          {b.blocked > 0 && <span className="text-[11.5px] text-oink-2">{b.blocked} waiting</span>}
          {b.mine > 0 && <span className="text-[11.5px] text-oink-2">{b.mine} yours</span>}
          {b.unseen > 0 && <span className="text-[11.5px] text-oink-2">{b.unseen} step{b.unseen === 1 ? "" : "s"} not visible to you</span>}
        </span>
        <span className="text-[19px] font-semibold tracking-[-0.025em] leading-[1.2]">{b.title}</span>
        {b.owner_name && <span className="text-[12.5px] text-oink-2">run by <Faced face={b.owner_face} onDark>{b.owner_name}</Faced>{b.part && <> · your part: {b.part}</>}</span>}
      </span>
      <span className="pl-2">{b.total ? <Chain segments={b.segments} /> : <span className="text-[12.5px] text-oink-2">{b.unseen ? "No step you can see." : "No jobs in it yet."}</span>}</span>
      <span className="flex items-end justify-between gap-3 pl-2">
        <span className="grid gap-0.5 min-w-0"><span className="text-[17px] font-bold tracking-[-0.03em] truncate"><Sums by={Object.fromEntries(cost)} /></span><span className="text-[11.5px] text-oink-2">{b.unseen ? "cost of what you can see" : "total cost"}</span></span>
        <span className="grid gap-0.5 justify-items-end"><span className="text-[17px] font-bold">{b.total ? `${pct}%` : "—"}</span><span className="text-[11.5px] text-oink-2 whitespace-nowrap">{b.done} of {b.total} closed</span></span>
      </span>
    </Link>
  );
}
