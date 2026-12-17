// Post (legacy/src/app/make "Post the block"): the rows ticked become jobs; two or more become a project with the dependencies
// above, a single row posts on its own. The same fields the act has always read: title, deadline, when funds are held, who
// sees the jobs, which rows go. 2026-12-08 (the owner: no explainer text): the plan's caps as chips over the form, what each means
// behind an "i"; the rows to post and the settings as two ringed cards side by side.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { ButtonLink, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { postPlanAction } from "@/app/_actions/studio";
import { TICK_WORDS } from "@/core/tick-words";
import { PickRows } from "./PickRows";
import { RAISE_FEE } from "@/modules/agent/ui/BrickParts";
import { capWord } from "@/core/plan-shape";
import { headline } from "@/core/text";
import { Info } from "./Info";
import { CARD, CHIP, COUNT, GOLD, H2 } from "./plan-type";

type Row = { seq: number; title: string; price: bigint | null; currency: string; fieldId?: string; postedJobId?: string | null };

type Room = { plan: string; open: number; maxOpen: number; projects: number; maxProjects: number; maxRows: number };

/** The plan's caps said before Post, not only in its refusal (legacy MakeDesk): open jobs, whether a new project fits, the plan's size. */
function Gates({ room, left, makesProject, atRows }: { room: Room; left: number; makesProject: boolean; atRows: boolean }) {
  const fit = Math.max(0, room.maxOpen - room.open);
  const over = left > fit;
  const projectCap = makesProject && left > 1 && room.projects >= room.maxProjects;
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className={`${CHIP} bg-sunk text-ink-2`}>{Number.isFinite(room.maxOpen) ? `${room.plan} allows ${capWord(room.maxOpen)} open jobs at once` : `${room.plan}: no limit on open jobs`}</span>
      <span className={`${CHIP} bg-sunk text-ink-2 tabular-nums`}>{room.open} open now</span>
      {over
        ? <span className={`${CHIP} bg-disputed-room text-disputed-deep`}>{fit === 0 ? "None" : fit} of {left} fit</span>
        : <span className={`${CHIP} bg-verified-room text-verified-deep`}>{left === 1 ? "It fits" : `All ${left} fit`}</span>}
      {projectCap && (
        <span className="inline-flex items-center gap-1.5">
          <span className={`${CHIP} ${GOLD}`}>{room.projects} of {room.maxProjects} projects</span>
          <Info about="the project limit">Two or more rows posted together make a project, and {room.plan} allows {room.maxProjects}. Tick one row at a time to post single jobs: they are not capped this way, and only the order between them is lost.</Info>
        </span>
      )}
      {atRows && <span className={`${CHIP} bg-sunk text-ink-2`}>{capWord(room.maxRows)} jobs at most on {room.plan}</span>}
      {(over || atRows) && <ButtonLink href="/premium" tone="line" size="sm" className="ml-1">See plans</ButtonLink>}
    </div>
  );
}

export function PlanPost({ plan, actor, room, hasProject, capitalWhy = null }: { plan: { id: string; objective: string; rows: Row[] }; actor: Actor; room: Room; hasProject: boolean; /** why this company may not post capital rows yet (client call 2026-11-07, P13) */ capitalWhy?: string | null }) {
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const left = plan.rows.filter((r) => !r.postedJobId).length;
  return (
    <section aria-labelledby="post-h" className="grid gap-3.5 min-w-0">
      <h2 id="post-h" className={H2}>Post all or some <span className={COUNT}>{left}</span></h2>
      <Gates room={room} left={left} makesProject={!hasProject} atRows={plan.rows.length >= room.maxRows} />
      <ActForm gate={canAct} action={postPlanAction} submit="Post" tone="brand"
        after={<Link href="/premium" className="text-[12.5px] font-semibold text-ink-2 underline">Open-job caps by plan</Link>} /* the cap refusal names Premium; the link lives here, not in the sentence */
        className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start">
        <input type="hidden" name="planId" value={plan.id} />
        <div className={`${CARD} arrive`} style={{ "--delay": "40ms" } as React.CSSProperties}><PickRows rows={plan.rows.map((r) => ({ seq: r.seq, title: r.title, price: r.fieldId === "CP" ? RAISE_FEE.minor.toString() : r.price === null || r.price === undefined ? null : r.price.toString(), currency: r.fieldId === "CP" ? RAISE_FEE.currency : r.currency, posted: !!r.postedJobId, locked: r.fieldId === "CP" ? capitalWhy : null }))} /></div>
        <div className={`${CARD} arrive grid gap-4`} style={{ "--delay": "80ms" } as React.CSSProperties}>
          <Field label="Project title"><Input name="title" defaultValue={headline(plan.objective, 160)} maxLength={160} /></Field>
          <Field label="Deadline for every job"><Input name="deadline" type="datetime-local" /></Field>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <Field label="Funds are held"><Select name="hold" defaultValue="on_accept"><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held</option></Select></Field>
            <Field label="Who can see the jobs"><Select name="visibility" defaultValue="public"><option value="public">everyone</option><option value="members">members only</option></Select></Field>
          </div>
          {/* what goes out becomes this company's own trade, offered to it alone next time (client call 2026-10-19, item 34) */}
          <div className="flex items-center gap-2 pt-3.5 border-t border-line">
            <label className="flex items-center gap-2 text-[13.5px] font-semibold text-ink cursor-pointer">
              <input type="checkbox" name="keep" defaultChecked className="accent-brand w-4 h-4" />
              Keep as our trade
            </label>
            <Info about="keeping it as a trade" side="right">Offered to your company alone next time, by the project title. No prices are kept.</Info>
          </div>
          <label className="flex items-start gap-2 text-[13px] text-ink-2 cursor-pointer"><input type="checkbox" name="confirmed" required className="accent-brand mt-0.5 w-4 h-4 shrink-0" />{TICK_WORDS}</label>
        </div>
      </ActForm>
    </section>
  );
}
