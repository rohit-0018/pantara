"use client";
// The first three answers on Join, asked in the order a person thinks them: company or individual, then the name that fits
// that answer, then the address. An individual is asked for their own name, never a company's (2026-10-16).
import { useState } from "react";
import { Field, Input, Select } from "@/ui/prim";

export function JoinWho() {
  const [kind, setKind] = useState<"company" | "individual">("company");
  const person = kind === "individual";
  return (
    <>
      <Field label="Company or individual?" hint={person ? "You work under your own name. You can make a company later and act as either." : "A company account; you can invite colleagues once you are in."}>
        <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value === "individual" ? "individual" : "company")}>
          <option value="company">A company</option>
          <option value="individual">An individual</option>
        </Select>
      </Field>
      <Field label={person ? "Your name" : "Company name"} hint={person ? "As people who pay you know you." : undefined}>
        <Input name="companyName" required maxLength={120} autoComplete={person ? "name" : "organization"} placeholder={person ? "Ada Okafor" : "Acme Audits Ltd"} />
      </Field>
      <Field label="Handle" hint={`Your address: pantara/record/${person ? "ada-okafor" : "your-handle"}. Lowercase letters, digits, hyphens.`}>
        <Input name="handle" required pattern="[a-z0-9][a-z0-9-]{1,28}[a-z0-9]" placeholder={person ? "ada-okafor" : "acme-audits"} />
      </Field>
    </>
  );
}
