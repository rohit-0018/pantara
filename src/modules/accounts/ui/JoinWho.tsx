"use client";
// The first three answers on Join, asked in the order a person thinks them: company or individual, then the name that fits
// that answer, then the address. An individual is asked for their own name, never a company's (2026-10-16).
import { useState } from "react";
import { Field, Input } from "@/ui/prim";

const KINDS = [
  { id: "company", label: "A company", says: "Invite colleagues once you are in." },
  { id: "individual", label: "Just me", says: "You work under your own name." },
] as const;

export function JoinWho() {
  const [kind, setKind] = useState<"company" | "individual">("company");
  const person = kind === "individual";
  return (
    <>
      <fieldset className="grid gap-2">
        <legend className="block text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Company or individual?</legend>
        <div className="grid grid-cols-2 gap-2">
          {KINDS.map((k) => (
            <label key={k.id} className="cursor-pointer rounded-[14px] px-4 py-3 grid gap-0.5 bg-sunk text-ink has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
              <span className="flex items-center gap-2 font-semibold text-[14px]"><input type="radio" name="kind" value={k.id} checked={kind === k.id} onChange={() => setKind(k.id)} className="accent-brand" />{k.label}</span>
              <span className={`text-[12px] ${kind === k.id ? "text-oink-2" : "text-ink-2"}`}>{k.says}</span>
            </label>
          ))}
        </div>
        {person && <span className="text-[12.5px] text-ink-3">You can make a company later and act as either.</span>}
      </fieldset>
      <Field label={person ? "Your name" : "Company name"} hint={person ? "As people who pay you know you." : undefined}>
        <Input name="companyName" required maxLength={120} autoComplete={person ? "name" : "organization"} placeholder={person ? "Ada Okafor" : "Acme Audits Ltd"} />
      </Field>
      <Field label="Handle" hint={`Your page: pantara/record/${person ? "ada-okafor" : "acme-audits"}. Lowercase letters, digits, hyphens.`}>
        <Input name="handle" required pattern="[a-z0-9][a-z0-9-]{1,28}[a-z0-9]" placeholder={person ? "ada-okafor" : "acme-audits"} />
      </Field>
    </>
  );
}
