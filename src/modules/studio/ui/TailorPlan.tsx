// Fit this plan to you (client call 2026-10-19, item 34): the template's questions, each a few choices, the plan's own answers ticked.
// Answering makes the rows again from the template, so the box says that hand edits go before anyone presses it.
import type { Actor } from "@/core/session";
import type { Question } from "@/core/ports/engine";
import { allowed } from "@/core/authz";
import { Fold } from "@/ui/PageTabs";
import { ActForm } from "@/ui/ActForm";
import { tailorPlanAction } from "@/app/_actions/studio";

export function TailorPlan({ planId, title, questions, answers, actor }: { planId: string; title: string; questions: Question[]; answers: Record<string, string | string[]>; actor: Actor }) {
  const asked = Object.keys(answers).length > 0; // open until the first answers, so a template's questions are not missed
  return (
    <section aria-label="Fit this plan to you">
      <Fold open={!asked} title="Fit this plan to you" meta={`${questions.length} question${questions.length === 1 ? "" : "s"}${asked ? " · answered" : ""}`}>
        <p className="text-[13px] text-ink-2 max-w-[70ch]">&quot;{title}&quot; is the least this work needs. Answer these and the jobs are made again to fit, with no credits used. Changes you made to the jobs by hand are replaced.</p>
        <ActForm gate={allowed(actor, "company.act", null)} action={tailorPlanAction} submit="Fit the plan" tone="brand" className="grid gap-4">
          <input type="hidden" name="planId" value={planId} />
          <div className="grid md:grid-cols-2 gap-3">
            {questions.map((q) => (
              <fieldset key={q.id} className="grid gap-2 rounded-[16px] bg-paper p-4 shadow-[inset_0_0_0_1px_var(--color-line-2)]">
                <legend className="float-left w-full text-[14px] font-semibold leading-snug mb-1">{q.ask}</legend>{/* floated, a legend sits inside the card instead of across its top border (issue sheet #15) */}
                {q.multi && <p className="text-[12.5px] text-ink-3">Tick all that apply</p>}
                {q.options.map((o) => (
                  <label key={o.value} className="flex items-center gap-2 text-[13.5px] cursor-pointer">
                    {/* several answers (design/32: what the member already has) are ticks; "nothing yet" counts only when nothing else is ticked */}
                    <input type={q.multi ? "checkbox" : "radio"} name={`answer.${q.id}`} value={o.value} defaultChecked={([] as string[]).concat(answers[q.id] ?? q.options[0]!.value).includes(o.value)} className="accent-[var(--color-brand-deep)]" />
                    {o.label}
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
