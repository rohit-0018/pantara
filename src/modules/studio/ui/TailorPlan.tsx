// Fit this plan to you (client call 2026-10-19, item 34): the template's questions, each a few choices, the plan's own answers ticked.
// Answering makes the rows again from the template, so the box says that hand edits go before anyone presses it.
import type { Actor } from "@/core/session";
import type { Question } from "@/core/ports/engine";
import { allowed } from "@/core/authz";
import { PRoom, H } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { tailorPlanAction } from "@/app/_actions/studio";

export function TailorPlan({ planId, title, questions, answers, actor }: { planId: string; title: string; questions: Question[]; answers: Record<string, string>; actor: Actor }) {
  return (
    <section aria-label="Fit this plan to you"><PRoom tone="soft" as="div" className="grid gap-5">
      <H level={3} sub={`"${title}" is the least this work needs. Answer these and the rows are made again to fit, with no credits used. Changes you made to the rows by hand are replaced.`}>Fit this plan to you</H>
      <ActForm gate={allowed(actor, "company.act", null)} action={tailorPlanAction} submit="Fit the plan" tone="brand" className="grid gap-4">
        <input type="hidden" name="planId" value={planId} />
        <div className="grid md:grid-cols-2 gap-4">
          {questions.map((q) => (
            <fieldset key={q.id} className="grid gap-2 rounded-[20px] border border-line bg-surface p-4">
              <legend className="float-left w-full text-[14px] font-semibold leading-snug mb-1">{q.ask}</legend>{/* floated, a legend sits inside the card instead of across its top border (issue sheet #15) */}
              {q.options.map((o) => (
                <label key={o.value} className="flex items-center gap-2 text-[13.5px] cursor-pointer">
                  <input type="radio" name={`answer.${q.id}`} value={o.value} defaultChecked={(answers[q.id] ?? q.options[0]!.value) === o.value} className="accent-[var(--color-brand-deep)]" />
                  {o.label}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </ActForm>
    </PRoom></section>
  );
}
