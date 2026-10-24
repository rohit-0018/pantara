// "Just me": where you are based, the law contracts name, the currency and timezone figures use; links and a CV if you like (Kirill 2026-10-21)
import { detailsOf } from "@/modules/accounts/queries";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Select } from "@/ui/prim";
import { CURRENCIES } from "@/core/money";
import { countryNames } from "@/core/countries"; // picked, not typed, so the law it suggests is never a guess (2026-10-23)
import { CONTRACT_LAWS } from "@/modules/accounts/schema";
import { onboardMeAction } from "@/app/_actions/onboarding-who";

export async function MeStep({ personId }: { personId: string }) {
  const p = await detailsOf(personId);
  const zones = Intl.supportedValuesOf("timeZone");
  return (
    <ActForm action={onboardMeAction} submit="Next" tone="dark" className="grid gap-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Country"><Select name="country" defaultValue={p.country ?? ""} autoComplete="country-name">
          <option value="" hidden>Choose your country</option>
          {p.country && !countryNames().includes(p.country) && <option value={p.country}>{p.country}</option>}
          {countryNames().map((c) => <option key={c}>{c}</option>)}
        </Select></Field>
        <Field label="City" hint="If you like."><Input name="city" maxLength={120} autoComplete="address-level2" placeholder="e.g. London" /></Field>
        <Field label="Law for your contracts" hint="Suggested from your country if you leave it.">
          <Select name="contractLaw" defaultValue={p.contract_law ?? ""}><option value="" hidden>Suggest from my country</option>{Object.entries(CONTRACT_LAWS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Select>
        </Field>
        <Field label="Currency for every figure"><Select name="currency" defaultValue={p.currency}>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
        <Field label="Timezone"><Select name="timezone" defaultValue={p.timezone}>{zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}</Select></Field>
      </div>
      <Field label="One line about your work" hint="Optional."><Input name="headline" maxLength={160} defaultValue={p.headline ?? ""} placeholder="e.g. Front ends for DeFi teams" /></Field>
      <fieldset className="grid gap-3">
        <legend className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Show your work (optional)</legend>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Website"><Input name="link_website" type="url" maxLength={500} placeholder="https://" /></Field>
          <Field label="X / Twitter"><Input name="link_x" type="url" maxLength={500} placeholder="https://x.com/…" /></Field>
          <Field label="LinkedIn"><Input name="link_linkedin" type="url" maxLength={500} placeholder="https://linkedin.com/in/…" /></Field>
          <Field label="Other link"><Input name="link_other" type="url" maxLength={500} placeholder="https://" /></Field>
        </div>
        <Field label="CV" hint="A PDF."><Input name="cv" type="file" accept="application/pdf" /></Field>
        <label className="flex items-start gap-2 text-[13px] text-ink-2"><input type="checkbox" name="linksPublic" className="mt-1 accent-brand" /> Show these links on my public profile.</label>
      </fieldset>
    </ActForm>
  );
}
