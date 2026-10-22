"use client";
// A form with no Save button: a switch, a choice or a select change sends it at once (Settings revamp 2026-10-22). It says "Saved" beside
// the control, or the act's refusal, and on a refusal puts the controls back as they were, so the screen never shows a choice that was not
// kept. Text that is typed still goes through ActForm and its button.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { newOp, type FormAction } from "./ActForm";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { useFormCompany } from "./FormCompany";
import { Icon } from "./icons";

const SAID_MS = 3000;

export function InstantForm({ action, children, className, statusClassName }: { action: FormAction; children: React.ReactNode; className?: string; statusClassName?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const op = useRef<string | null>(null);
  const as = useFormCompany();
  const [state, formAction, pending] = useActionState((prev: Outcome | null, data: FormData) => { op.current ??= newOp(); data.set(OP_FIELD, op.current); return action(prev, data); }, null);
  const [faded, setFaded] = useState<Outcome | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (!state) return;
    op.current = null;
    if (state.ok) { router.refresh(); const t = setTimeout(() => setFaded(state), SAID_MS); return () => clearTimeout(t); }
    form.current?.reset(); // the refused choice is not what is kept
  }, [state, router]);
  const onChange = (e: React.FormEvent<HTMLFormElement>) => {
    const t = e.target as HTMLInputElement;
    if (t.type === "checkbox" || t.type === "radio" || t.tagName === "SELECT") form.current?.requestSubmit();
  };
  const shown = pending ? null : state && faded !== state ? state : null;
  return (
    // sent by hand, not as the form's action: React resets a form after its action, and a switch would flick back until the refresh
    <form ref={form} onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => formAction(d)); }} onChange={onChange} className={className}>
      <input type="hidden" name={AS_FIELD} value={as} />
      {children}
      <span aria-live="polite" className={`text-[12.5px] font-semibold min-h-5 inline-flex items-center gap-1.5 ${shown && !shown.ok ? "text-disputed-deep" : "text-verified-deep"} ${statusClassName ?? ""}`}>
        {pending ? <span className="text-ink-3 font-normal">Saving…</span>
          : shown ? (shown.ok ? <><Icon name="check" size={14} /><span>Saved<span className="sr-only">. {shown.says}</span></span></> : <span className="max-w-[44ch]">{shown.says}</span>) : null}
      </span>
    </form>
  );
}
