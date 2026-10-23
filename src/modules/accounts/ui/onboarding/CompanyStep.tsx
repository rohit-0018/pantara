// "A company, I'm setting it up": its name and handle, where it is registered, its size, website and number (Kirill 2026-10-21)
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Select } from "@/ui/prim";
import { onboardCompanyAction } from "@/app/_actions/onboarding-who";

const SIZES = [["1", "Just me"], ["2-10", "2–10"], ["11-50", "11–50"], ["51-200", "51–200"], ["201+", "200+"]] as const;

export function CompanyStep() {
  return (
    <ActForm action={onboardCompanyAction} submit="Next" tone="dark" className="grid gap-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Company name"><Input name="name" required maxLength={120} autoComplete="organization" placeholder="e.g. Northwind Audits Ltd" /></Field>
        <Field label="Handle" hint="Its page address. Lowercase letters, digits, hyphens."><Input name="handle" required pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" placeholder="e.g. northwind-audits" /></Field>
        <Field label="Where is it registered?"><Input name="registeredIn" maxLength={80} placeholder="e.g. England and Wales" /></Field>
        <Field label="How many people work there?"><Select name="size" defaultValue="2-10">{SIZES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Website"><Input name="website" type="url" maxLength={300} placeholder="https://" /></Field>
        <Field label="Company number"><Input name="registrationNumber" maxLength={60} placeholder="e.g. 12345678" /></Field>
      </div>
      <label className="flex items-start gap-2 text-[13px] text-ink-2"><input type="checkbox" name="notRegistered" className="mt-1 accent-brand" /> Not registered yet, so no company number.</label>
    </ActForm>
  );
}
