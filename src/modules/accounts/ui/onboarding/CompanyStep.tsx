"use client";
import { useState } from "react";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { createCompanyAction } from "@/app/_actions/onboarding-who";

export function CompanyStep() {
  const [handle, setHandle] = useState("");

  return (
    <ActForm action={createCompanyAction} submit="Create company" tone="dark" className="grid gap-4 max-w-[600px]">
      <input type="hidden" name="kind" value="company" />
      <Field label="Company name" hint="Official or trading name of your business.">
        <Input name="name" required maxLength={120} placeholder="e.g. Northwind Audits Ltd" />
      </Field>
      <Field label="Company handle" hint={`Your public company page: pantara/record/${handle || "your-handle"}`}>
        <Input
          name="handle"
          required
          pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
          placeholder="e.g. northwind-audits"
          onInput={(e) => setHandle(e.currentTarget.value.trim().toLowerCase())}
        />
      </Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Registered jurisdiction" hint="Where the company is incorporated.">
          <Input name="registeredIn" maxLength={120} placeholder="e.g. United Kingdom" />
        </Field>
        <Field label="Registration number" hint="Company number or tax ID.">
          <Input name="registrationNumber" maxLength={120} placeholder="e.g. 12345678" />
        </Field>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Website" hint="Must begin with https://">
          <Input name="website" type="url" maxLength={500} placeholder="https://example.com" />
        </Field>
        <Field label="Location" hint="Headquarters or operating city.">
          <Input name="location" maxLength={120} placeholder="e.g. London" />
        </Field>
      </div>
      <Field label="What the company does" hint="Brief summary of your service or product.">
        <Input name="trade" maxLength={120} placeholder="e.g. Smart-contract audits for DeFi protocols" />
      </Field>
    </ActForm>
  );
}
