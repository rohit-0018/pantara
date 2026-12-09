// Keep a plan as this company's own trade without posting it (client call 2026-10-19, item 34): named in a few words, offered to the
// company alone next time; what that means sits behind the "i" beside the field (the owner 2026-12-08: no explainer text).
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Input } from "@/ui/prim";
import { Fold } from "@/ui/PageTabs";
import { ActForm } from "@/ui/ActForm";
import { saveAsTemplateAction } from "@/app/_actions/studio";
import { headline } from "@/core/text";
import { Info } from "./Info";

export function KeepTrade({ planId, objective, actor }: { planId: string; objective: string; actor: Actor }) {
  return (
    <Fold title="Keep as our trade">
      <ActForm gate={allowed(actor, "company.act", null)} action={saveAsTemplateAction} submit="Keep it" tone="line" className="grid gap-3 max-w-[560px]" fleeting>
        <input type="hidden" name="planId" value={planId} />
        <div>
          <span className="flex items-center gap-1.5 mb-1.5"><label htmlFor={`keep-${planId}`} className="text-[13px] font-semibold text-ink-2">Name the trade</label><Info about="keeping a trade">The Studio offers it to your company next time, and to nobody else. Prices are not kept.</Info></span>
          <Input id={`keep-${planId}`} name="title" defaultValue={headline(objective, 160)} maxLength={160} minLength={6} required />
        </div>
      </ActForm>
    </Fold>
  );
}
