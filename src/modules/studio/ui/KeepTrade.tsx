// Keep a plan as this company's own trade without posting it (client call 2026-10-19, item 34): named in a few words, offered to the
// company alone next time.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { saveAsTemplateAction } from "@/app/_actions/studio";
import { headline } from "@/core/text";

export function KeepTrade({ planId, objective, actor }: { planId: string; objective: string; actor: Actor }) {
  return (
    <details className="rounded-[20px] border border-line p-4 text-[13.5px]">
      <summary className="cursor-pointer font-semibold">Keep this plan as our trade, without posting it</summary>
      <ActForm gate={allowed(actor, "company.act", null)} action={saveAsTemplateAction} submit="Keep it" tone="line" className="grid gap-3 mt-3 max-w-[560px]" fleeting>
        <input type="hidden" name="planId" value={planId} />
        <Field label="Name the trade" hint="The Studio offers it to your company next time, and to nobody else. Prices are not kept."><Input name="title" defaultValue={headline(objective, 160)} maxLength={160} minLength={6} required /></Field>
      </ActForm>
    </details>
  );
}
