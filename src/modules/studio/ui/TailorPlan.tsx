// Fit this plan to you (client call 2026-10-19, item 34): the template's questions side by side, each a few choices, the plan's own
// answers ticked. Answering makes the rows again from the template, so the box says that hand edits go before anyone presses it.
import type { Actor } from "@/core/session";
import type { Question } from "@/core/ports/engine";
import { allowed } from "@/core/authz";
import { ActForm } from "@/ui/ActForm";
import { tailorPlanAction } from "@/app/_actions/studio";

export function TailorPlan({ planId, title, questions, answers, actor }: { planId: string; title: string; questions: Question[]; answers: Record<string, string>; actor: Actor }) {
  return (
    <section aria-label="Fit this plan to you" className="rounded-[20px] border border-line p-4 md:p-5 grid gap-3">
      <div className="grid gap-0.5">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Fit this plan to you</h2>
        <p className="text-[12.5px] text-ink-2">Answer and the rows are made again from “{title}”, with no credits used. Rows you changed by hand are replaced.</p>
      </div>
      <ActForm gate={allowed(actor, "company.act", null)} action={tailorPlanAction} submit="Fit the plan" tone="dark" className="grid gap-3">
        <input type="hidden" name="planId" value={planId} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-3">
          {questions.map((q) => (
            <fieldset key={q.id} className="grid gap-1.5 content-start min-w-0">
              <legend className="float-left w-full text-[13px] font-semibold leading-snug mb-0.5">{q.ask}</legend>{/* floated, a legend sits inside its box instead of across its top edge (issue sheet #15) */}
              {q.options.map((o) => (
                <label key={o.value} className="flex items-center gap-2 text-[13px] cursor-pointer">
                  <input type="radio" name={`answer.${q.id}`} value={o.value} defaultChecked={(answers[q.id] ?? q.options[0]!.value) === o.value} className="accent-[var(--color-brand-deep)]" />
                  {o.label}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </ActForm>
    </section>
  );
}
