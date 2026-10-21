"use client";
// A password Field with Show/Hide beside it, outside the label (Differences 9); data-secret keeps ActForm from refilling a shown one.
import { useId, useState } from "react";
import { Field, Input } from "./prim";
import { Icon } from "./icons";

export function PasswordField({ label, hint, ...p }: Omit<React.ComponentProps<"input">, "type"> & { label: string; hint?: string }) {
  const [shown, setShown] = useState(false);
  const id = useId();
  const toggle = (
    <button type="button" onClick={() => setShown((s) => !s)} aria-controls={id}
      className="grid place-items-center size-9 rounded-full text-ink-2 hover:bg-sunk focus-visible:ring-2 focus-visible:ring-brand outline-none">
      <Icon name={shown ? "eye-off" : "eye"} />{/* the name is text, not aria-label, so getByLabel("Password") still finds only the input */}
      <span className="sr-only">{shown ? "Hide password" : "Show password"}</span>
    </button>
  );
  return (
    <Field label={label} hint={hint} trail={toggle}>
      <Input {...p} id={id} type={shown ? "text" : "password"} data-secret="" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="pr-12" />
    </Field>
  );
}
