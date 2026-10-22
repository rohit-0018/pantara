"use client";
import { useState } from "react";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { createCompanyAction } from "@/app/_actions/onboarding-who";

type Props = {
  personName?: string | null;
  personHandle?: string | null;
  defaultCountry?: string | null;
  defaultContractLaw?: string | null;
};

export function MeStep({ personName, personHandle, defaultCountry, defaultContractLaw }: Props) {
  const [handle, setHandle] = useState(personHandle ?? "");

  return (
    <ActForm action={createCompanyAction} submit="Create your record" tone="dark" className="grid gap-4 max-w-[600px]">
      <input type="hidden" name="kind" value="individual" />
      <Field label="Your name" hint="As counterparties who work with you know you.">
        <Input name="name" required maxLength={120} defaultValue={personName ?? ""} placeholder="e.g. Ada Okafor" />
      </Field>
      <Field label="Username / Handle" hint={`Your public page address: pantara/record/${handle || "your-handle"}`}>
        <Input
          name="handle"
          required
          pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
          defaultValue={personHandle ?? ""}
          placeholder="e.g. ada-okafor"
          onInput={(e) => setHandle(e.currentTarget.value.trim().toLowerCase())}
        />
      </Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Country of residence" hint="Where you live and pay taxes.">
          <Input name="country" maxLength={120} defaultValue={defaultCountry ?? ""} placeholder="e.g. United Kingdom" />
        </Field>
        <Field label="Contract law" hint="The legal jurisdiction your contracts answer to.">
          <Input name="contractLaw" maxLength={120} defaultValue={defaultContractLaw ?? ""} placeholder="e.g. English law" />
        </Field>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="City or location" hint="Shows on your public record.">
          <Input name="location" maxLength={120} placeholder="e.g. London" />
        </Field>
        <Field label="What you do" hint="Your primary skill or trade.">
          <Input name="trade" maxLength={120} placeholder="e.g. Security researcher" />
        </Field>
      </div>
    </ActForm>
  );
}
