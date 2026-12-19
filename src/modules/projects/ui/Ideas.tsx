// Ideas from Pantara AI (Checklist 47-48): what it noticed and the evidence, how sure it is, the suggested move, the cost and expected
// result, which pot pays and who would do it, and why. "Do it" opens a short confirm card: which plan it joins (or a new one), then
// it is added; within the limits it runs at once, otherwise it waits on the to-do list. Server component; the forms are ActForms.
import Link from "next/link";
import { fmt, takeRate } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { doIdeaAction, dismissIdeaAction } from "@/app/_actions/project-page";
import { SURE_LABEL, WHO_LABEL } from "../ideas";

type Gate = { ok: true } | { ok: false; why: string };
export type IdeaView = { id: string; noticed: string; evidence: string; evidenceHref: string | null; sure: "high" | "medium" | "low"; move: string; costMinor: bigint | null; costCredits: number | null; currency: string; expected: string; potName: string | null; who: "in_house" | "ai" | "people"; whoWhy: string; state: string };
const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";

export const ideasLine = (ideas: IdeaView[]) => (ideas.length ? `${ideas.length} ${ideas.length === 1 ? "idea" : "ideas"} from what Pantara checked` : "No ideas yet · they come from the weekly checks");

export function Ideas({ ideas, plans, canEdit, isOwner, gate, open }: { ideas: IdeaView[]; plans: { id: string; goal: string }[]; canEdit: boolean; isOwner: boolean; gate: Gate; open?: string }) {
  if (!ideas.length) return <p className="text-[13px] text-ink-2">No ideas yet. Pantara AI suggests moves from what it checks itself, such as the weekly website check; switch that on under Switches.</p>;
  return (
    <ul className="grid gap-2.5">
      {ideas.map((i) => {
        const cost = i.costMinor != null ? fmt(i.costMinor + takeRate(i.costMinor), i.currency) : i.costCredits != null ? `${i.costCredits} credits` : "Priced when it is planned";
        return (
          <li key={i.id} id={`idea-${i.id}`} className="grid gap-2 rounded-[14px] border border-line bg-surface p-3.5 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <b className="text-[14.5px] font-semibold text-ink [overflow-wrap:anywhere]">{i.move}</b>
              <span className="shrink-0 text-[11.5px] font-semibold text-ink-3">{SURE_LABEL[i.sure]}</span>
            </div>
            <p className="text-[13px] text-ink-2">Noticed: {i.noticed}</p>
            <p className="text-[12.5px] text-ink-3">Evidence: {i.evidenceHref ? <Link href={i.evidenceHref} className="underline underline-offset-2">{i.evidence}</Link> : i.evidence}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
              <dt className="text-ink-3">Cost</dt><dd className="text-ink-2">{cost}</dd>
              <dt className="text-ink-3">Expected</dt><dd className="text-ink-2">{i.expected}</dd>
              <dt className="text-ink-3">Paid from</dt><dd className="text-ink-2">{i.who === "ai" ? "Your monthly credits" : i.potName ?? "No pot yet: set one to let Pantara AI act within it"}</dd>
              <dt className="text-ink-3">Who</dt><dd className="text-ink-2">{WHO_LABEL[i.who]}: {i.whoWhy}</dd>
            </dl>
            {i.state === "waiting" && <p className="text-[12.5px] font-semibold text-ink">Waiting for your yes: it is over the limits.</p>}
            {canEdit && (
              <div className="flex flex-wrap gap-2 items-start">
                <details className="grow" open={open === i.id}>
                  <summary className="cursor-pointer inline-flex rounded-full border border-ink bg-ink text-paper px-3 py-1 text-[12.5px] font-semibold">Do it</summary>
                  <ActForm action={doIdeaAction} submit={i.who === "ai" ? `Confirm: ${cost}` : "Add it to the plan"} gate={gate} className="mt-2 grid gap-2 rounded-[12px] bg-paper p-3">
                    <input type="hidden" name="ideaId" value={i.id} />
                    {isOwner && i.state === "waiting" && <input type="hidden" name="approve" value="yes" />}
                    <p className="text-[12.5px] text-ink-2">{i.move}. {i.who === "ai" ? "Pantara AI starts it as soon as you confirm." : "It joins the plan as a job; you post it when you are ready."}</p>
                    <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Add it to</span>
                      <select name="planId" defaultValue={plans[0]?.id ?? "new"} className={field}>{plans.map((p) => <option key={p.id} value={p.id}>{p.goal}</option>)}<option value="new">A new plan for it</option></select></label>
                  </ActForm>
                </details>
                <ActForm action={dismissIdeaAction} submit="Not now" tone="quiet" gate={gate}><input type="hidden" name="ideaId" value={i.id} /></ActForm>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
