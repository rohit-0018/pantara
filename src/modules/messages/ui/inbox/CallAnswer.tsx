// The answer to a call asked for: accept the time, or decline it and, if you like, suggest another (prototype "When suits you?").
// The same controls on the inbox card, the Requests page and the call's own page.
import { ActForm } from "@/ui/ActForm";
import { Input } from "@/ui/prim";
import { answerCallAction } from "@/app/_actions/messages";

type Verdict = { ok: true } | { ok: false; why: string };

export function CallAnswer({ callId, gate }: { callId: string; gate: () => Verdict }) {
  return (
    <div className="flex gap-2 flex-wrap items-end [&_form>div]:mt-0">
      <ActForm gate={gate()} action={answerCallAction} submit="Accept the time" tone="brand"><input type="hidden" name="callId" value={callId} /><input type="hidden" name="decision" value="accept" /></ActForm>
      <ActForm gate={gate()} action={answerCallAction} submit="Decline" tone="line" className="flex gap-2 items-end flex-wrap">
        <input type="hidden" name="callId" value={callId} /><input type="hidden" name="decision" value="decline" />
        <label className="grid gap-1 text-[12px] text-ink-2">Suggest another time (optional)<Input name="startsAt" type="datetime-local" className="py-1.5 bg-surface w-[13.5rem]" /></label>
      </ActForm>
    </div>
  );
}
