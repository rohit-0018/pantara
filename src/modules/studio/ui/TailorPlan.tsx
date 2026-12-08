// Fit this plan to you (client call 2026-10-19, item 34): the template's questions, each a few choices, the plan's own answers ticked.
// Answering makes the rows again from the template; that hand edits go is said behind the "i" beside the button (the owner 2026-12-08: no
// explainer text). Each question is a ringed card, each answer a tile that takes the brand's ring when picked (DoorPick).
import type { Actor } from "@/core/session";
import type { Question } from "@/core/ports/engine";
import { allowed } from "@/core/authz";
import { Fold } from "@/ui/PageTabs";
import { ActForm } from "@/ui/ActForm";
import { tailorPlanAction } from "@/app/_actions/studio";
import { Info } from "./Info";
import { CHIP } from "./plan-type";

const TILE = "flex items-center gap-2.5 min-w-0 rounded-[12px] bg-surface px-3 py-2 text-[13.5px] font-semibold text-ink-2 cursor-pointer transition-colors motion-reduce:transition-none shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-sunk has-[:checked]:text-ink has-[:checked]:bg-[color:var(--tint-brand)] has-[:checked]:shadow-[inset_0_0_0_1.5px_var(--color-brand)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink";

export function TailorPlan({ planId, title, questions, answers, actor }: { planId: string; title: string; questions: Question[]; answers: Record<string, string | string[]>; actor: Actor }) {
  const asked = Object.keys(answers).length > 0; // open until the first answers, so a template's questions are not missed
  return (
    <section aria-label="Fit this plan to you" className="arrive">
      <Fold open={!asked} title="Fit this plan to you" meta={<span className="inline-flex items-center gap-1.5">{asked && <span className={`${CHIP} bg-verified-room text-verified-deep`}>Answered</span>}<span>{questions.length} question{questions.length === 1 ? "" : "s"}</span></span>}>
        <ActForm gate={allowed(actor, "company.act", null)} action={tailorPlanAction} submit="Fit the plan" tone="brand" className="grid gap-4"
          after={<Info about="fitting the plan">&quot;{title}&quot; is the least this work needs. Fitting makes the jobs again from your answers, with no credits used. Changes you made to the jobs by hand are replaced.</Info>}>
          <input type="hidden" name="planId" value={planId} />
          <div className="grid md:grid-cols-2 gap-3">
            {questions.map((q) => (
              <fieldset key={q.id} className="grid gap-2 content-start rounded-[16px] bg-sunk p-3.5">
                <legend className="float-left w-full flex items-start justify-between gap-2 text-[14px] font-semibold leading-snug text-ink mb-1">{/* floated, a legend sits inside the card instead of across its top border (issue sheet #15) */}
                  <span>{q.ask}</span>{q.multi && <span aria-hidden className={`${CHIP} shrink-0 bg-surface text-ink-2`}>Any</span>}
                </legend>
                {q.options.map((o) => (
                  <label key={o.value} className={TILE}>
                    {/* several answers (design/32: what the member already has) are ticks; "nothing yet" counts only when nothing else is ticked */}
                    <input type={q.multi ? "checkbox" : "radio"} name={`answer.${q.id}`} value={o.value} defaultChecked={([] as string[]).concat(answers[q.id] ?? q.options[0]!.value).includes(o.value)} className="accent-brand w-4 h-4 shrink-0" />
                    <span className="min-w-0">{o.label}</span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        </ActForm>
      </Fold>
    </section>
  );
}
