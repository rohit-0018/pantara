// A project's head (2026-11-15 redesign): the way in, one line, one primary action. Crumbs and the Studio door on top; the card names the
// project, shows how far it is and what it is worth, and carries a one-line box that asks the Studio about it. The figures live in the rail.
import Link from "next/link";
import { Sums } from "@/ui/Approx";
import { stateWord } from "@/ui/labels";
import { Faced } from "@/ui/FaceName";
import { ProgressRing, Tile } from "@/modules/agent/ui/projectParts";
import type { ProjectView } from "../project-queries";
import { AskStudio } from "./AskStudio";
import { Clamp } from "./Clamp";
import { Tilt } from "@/ui/Tilt";
import { Crumbs } from "./Crumbs";
import { ProjectMenu } from "./ProjectMenu";
import "./project.css";

/** What the objective says beyond the title, which is often cut from it: nothing when the title already carries it. */
function beyond(title: string, objective: string): string {
  const t = title.toLowerCase(), o = objective.toLowerCase();
  let c = 0; while (c < t.length && c < o.length && t[c] === o[c]) c++;
  if (c < Math.min(40, o.length)) return objective;
  const rest = objective.slice(c), cut = rest.search(/[.!?]\s/);
  const next = (/^[\s.!?]/.test(rest) ? rest : cut >= 0 ? rest.slice(cut + 2) : rest).replace(/^[\s.!?…]+/, "").trim(); // a clipped title keeps the rest of its sentence
  return next.length < 30 || next.length < objective.length * 0.2 ? "" : next;
}

const has = (by: Record<string, bigint>) => Object.values(by).some((v) => v > 0n);

export function ProjectHead({ p, canAsk }: { p: ProjectView; canAsk: boolean }) {
  const about = p.objective ? beyond(p.title, p.objective) : "";
  const pct = p.figures.total ? p.figures.closed / p.figures.total : 0;
  return (
    <header className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <Crumbs trail={[{ label: "Studio", href: "/studio" }, { label: "Projects", href: "/projects" }, { label: p.title }]} />
        {p.isOwner && canAsk && (
          <div className="ml-auto flex items-center gap-2">
            <Link href={`/studio?project=${p.id}`} className="btn-depth btn-dark pj-press h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Open in the Studio</Link>
            <ProjectMenu projectId={p.id} title={p.title} />
          </div>
        )}
      </div>
      <div className="arrive pj-hero relative overflow-hidden rounded-[24px] border border-oline text-oink">
        <div className="grid gap-4 p-4 sm:p-6 grid-cols-[auto_minmax(0,1fr)] md:grid-cols-[auto_minmax(0,1fr)_auto] items-center">
          <span className="rounded-full drop-shadow-[0_6px_14px_rgba(255,77,46,.4)]"><ProgressRing pct={pct} size={68} dark /></span>
          <div className="grid gap-1.5 min-w-0">
            <span className="flex items-center gap-2 text-[12.5px] text-oink-2 flex-wrap">
              <Tile id={p.id} label={p.title} size={20} /><span className="font-mono tabular-nums">{p.code}</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11.5px] font-semibold text-oink">{stateWord("project", p.state)}</span>
              <span className="hidden sm:inline">run by <Link className="font-semibold text-oink hover:underline" href={`/record/${p.company_handle}`}><Faced face={p.company_face}>{p.company_name}</Faced></Link></span>
            </span>
            <Clamp as="h1" className={`font-display font-[800] ${p.title.length > 80 ? "text-[20px] md:text-[24px]" : "text-[24px] md:text-[32px]"} leading-[1.08] tracking-[-0.035em]`}>{p.title}</Clamp>
          </div>
          <Tilt className="col-span-2 md:col-span-1 flex md:grid items-baseline md:items-end md:justify-items-end gap-x-3 gap-y-0.5 flex-wrap border-t border-oline pt-3 md:border-0 md:pt-0 md:rounded-[18px] md:px-4 md:py-3 md:bg-white/[.06] md:shadow-[inset_0_0_0_1px_rgba(255,255,255,.1),0_18px_28px_-20px_rgba(0,0,0,.8)]">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-oink-2 md:order-1">Worth</span>
            <span className="font-display font-[800] text-[28px] md:text-[40px] leading-none tracking-[-0.04em] tabular-nums md:order-2 text-oink"><Sums by={p.totals.cost} /></span>
            <span className="text-[11.5px] text-oink-2 md:order-3">{has(p.upfront) ? <><Sums by={p.upfront} /> up front</> : "nothing up front"}{has(p.totals.committed) && <> · <Sums by={p.totals.remaining} /> to confirm</>}</span>
          </Tilt>
        </div>
        {about && <div className="px-4 sm:px-6 pb-4 -mt-1 text-[14px] leading-[1.55] text-oink-2 max-w-[78ch]"><Clamp lines={2}>{about}</Clamp></div>}
        {canAsk && <div className="px-4 sm:px-6 pb-5"><AskStudio projectId={p.id} title={p.title} /></div>}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10"><span className="pj-fill block h-full bg-brand rounded-r-full" style={{ width: `${Math.round(pct * 100)}%` }} /></span>
      </div>
    </header>
  );
}
