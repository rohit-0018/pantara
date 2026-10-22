"use client";
// Stage 2 · What brings you to Pantara? (Kirill 2026-10-21): a sentence with rotating examples, and his five ticks with his lines.
import { useEffect, useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { INTENTS, INTENT_EXAMPLES } from "../../wants";
import { onboardIntentAction } from "@/app/_actions/onboarding-wants";

const EVERY_MS = 3200;

export function IntentStep({ next, submit, had }: { next: string; submit: string; had: { intents: string[]; intent_note: string | null; intent_other: string | null } | null }) {
  const [i, setI] = useState(0);
  const [other, setOther] = useState(had?.intents.includes("other") ?? false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % INTENT_EXAMPLES.length), EVERY_MS);
    return () => clearInterval(t);
  }, []);
  return (
    <ActForm action={onboardIntentAction} submit={submit} tone="dark" className="grid gap-5">
      <input type="hidden" name="next" value={next} />
      <Field label="Say it in a sentence if you like">
        <Textarea name="intent_note" rows={2} maxLength={300} defaultValue={had?.intent_note ?? ""} placeholder={`“${INTENT_EXAMPLES[i]}”`} />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Tick all that apply</legend>
        {INTENTS.map((t) => (
          <label key={t.id} className="cursor-pointer grid gap-0.5 rounded-[18px] border border-line px-4 py-3 has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:checked]:border-transparent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
            <span className="flex items-center gap-2 text-[14.5px] font-semibold">
              <input
                type="checkbox"
                name="intents"
                value={t.id}
                defaultChecked={had?.intents.includes(t.id)}
                onChange={t.id === "other" ? (e) => setOther(e.target.checked) : undefined}
                className="size-4 accent-brand"
              />
              {t.label}
            </span>
            <span className="text-[13px] opacity-80 pl-6">{t.line}</span>
          </label>
        ))}
      </fieldset>
      {other && (
        <Field label="Something else" hint="Only if you ticked it.">
          <Input name="intent_other" maxLength={160} defaultValue={had?.intent_other ?? ""} autoFocus />
        </Field>
      )}
    </ActForm>
  );
}
