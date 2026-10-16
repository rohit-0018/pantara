// One job on My Work in the prototype's card: field rule, code, state, price, the project it sits in, who holds the next move,
// the deadline bar, the counterparty, and every move the job allows (the same controls as the job page).
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { JobCard, Label } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { WorkRow } from "../../queries";
import type { ProjectTag } from "../../work-queries";
import { JobControls } from "../JobControls";

const RUNNING = new Set(["open", "accepted", "delivered"]);

/** Whose move it is, in the work list's own words: yours (or your company's, for a viewer who reads but does not act), or whom it waits on. */
export function whoseMove(r: WorkRow, actor: Actor): string | null {
  if (r.move) return `${allowed(actor, "company.act", null).ok ? "Your move" : "Your company's move"}: ${r.move}`;
  if (r.waitsOn) return `Waits on ${r.waitsOn}`;
  return null;
}

export function WorkCard({ r, actor, project }: { r: WorkRow; actor: Actor; project?: ProjectTag }) {
  const tz = actor.settings;
  const counts = [r.offers > 0 && `${r.offers} offer${r.offers === 1 ? "" : "s"}`, r.questions > 0 && `${r.questions} question${r.questions === 1 ? "" : "s"}`, r.handOns > 0 && "a hand-on"].filter(Boolean);
  const move = whoseMove(r, actor);
  const running = RUNNING.has(r.state);
  const by = r.mine ? <>for {r.poster_name}</> : r.holder_name ? <>held by {r.holder_name}</> : <>nobody holds it yet</>;
  const byHref = r.mine ? `/record/${r.poster_handle}` : r.holder_handle ? `/record/${r.holder_handle}` : undefined;
  const fund = r.move?.startsWith("fund ") && allowed(actor, "company.act", null).ok;
  return (
    <JobCard code={r.code} title={r.title} state={r.state} field={{ id: r.field_id, name: r.field_name, hue: { solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep } }}
      price={r.price} currency={r.currency} href={`/jobs/${r.code}`}
      deadline={running ? r.deadline : null} from={r.accepted_at ?? r.posted_at}
      note={r.deadline ? `due ${fmtDate(r.deadline, tz)}` : "no deadline"} by={by} byHref={byHref}
      action={<>{fund && <ButtonLink href="/money#fund" tone="brand" size="sm">Fund it</ButtonLink>}<JobControls job={r} actor={actor} compact iConfirmed={r.iConfirmed} quiet /></>}>
      {project && (
        <div className="grid gap-1">
          <Link href={`/projects/${project.code}`} className="flex items-center justify-between gap-2 rounded-full bg-sunk px-3 h-8 text-[12px] hover:bg-line min-w-0">
            <span className="flex items-center gap-2 min-w-0"><span aria-hidden className="w-[3px] h-[11px] rounded-[2px] bg-ink shrink-0" /><span className="font-semibold tracking-[0.08em] text-[10.5px] text-ink-3">PROJECT</span><span className="font-semibold truncate">{project.title}</span></span>
            <span className="font-mono text-[11px] text-ink-3 shrink-0">{project.done}/{project.total} →</span>
          </Link>
          {project.frees > 0 && <span className="text-[11.5px] text-ink-3 pl-1">Frees <b className="text-ink-2">{project.frees}</b> job{project.frees === 1 ? "" : "s"}</span>}
        </div>
      )}
      {(move || r.fundingNote || counts.length > 0) && (
        <div className="rounded-[14px] bg-sunk px-3.5 py-3 grid gap-1 text-[13px]">
          <Label>Next hand</Label>
          {move && <span className="font-semibold" data-move={r.move ? "mine" : "theirs"}>{move}</span>}
          {r.fundingNote && <span className="text-[12px] text-ink-2">{r.fundingNote}</span>}
          {counts.length > 0 && <Link className="text-[12px] underline text-ink-2" href={`/jobs/${r.code}#threads`}>{counts.join(", ")}</Link>}
        </div>
      )}
    </JobCard>
  );
}
