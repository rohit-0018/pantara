"use client";
// Split and merge send the plan form with what is typed in it, so no edit is lost, plus one word saying which reshape. They are plain
// buttons, never submit buttons: Enter in any field of the plan must go on meaning "Save", not "split row 1".
import { Button } from "@/ui/prim";

export function ReshapeButton({ value, children, label, quiet, className, form: formId }: { value: string; children: React.ReactNode; label?: string; /** a small text control inside a row ("Take it out"), not a button among buttons */ quiet?: boolean; /** a whole control of its own (a segment), styled by the caller */ className?: string; /** the plan form's id, for a button drawn outside it (the Map tab) */ form?: string }) {
  const send = (e: React.MouseEvent<HTMLButtonElement>) => {
    const form = e.currentTarget.form ?? e.currentTarget.closest("form");
    if (!form) return;
    const word = document.createElement("input");
    word.type = "hidden"; word.name = "reshape"; word.value = value;
    form.appendChild(word);
    try { form.requestSubmit(); } finally { word.remove(); } // the form data is read while the submit is dispatched, so the word goes with it once
  };
  if (className) return <button type="button" form={formId} onClick={send} aria-label={label} className={className}>{children}</button>;
  if (quiet) return <button type="button" form={formId} onClick={send} aria-label={label} className="text-[11.5px] font-semibold text-ink-3 hover:text-ink underline-offset-2 hover:underline">{children}</button>;
  return <Button type="button" form={formId} tone="line" size="sm" onClick={send} aria-label={label}>{children}</Button>;
}
