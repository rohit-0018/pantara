"use client";
import { useState } from "react";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { createCompanyAction } from "@/app/_actions/onboarding-who";
import { CURRENCIES } from "@/core/money";

type Props = {
  personName?: string | null;
  personHandle?: string | null;
  defaultCountry?: string | null;
  defaultContractLaw?: string | null;
  defaultCurrency?: string | null;
  defaultTimezone?: string | null;
};

const CONTRACT_LAW_MAP: Record<string, string> = {
  "united kingdom": "English law",
  "uk": "English law",
  "england": "English law",
  "scotland": "Scots law",
  "united states": "Delaware law",
  "us": "Delaware law",
  "usa": "Delaware law",
  "germany": "German law",
  "deutschland": "German law",
  "france": "French law",
  "switzerland": "Swiss law",
  "netherlands": "Dutch law",
  "singapore": "Singapore law",
  "ireland": "Irish law",
  "canada": "Ontario law",
  "australia": "Australian law",
  "india": "Indian law",
  "japan": "Japanese law",
  "spain": "Spanish law",
  "italy": "Italian law",
  "sweden": "Swedish law",
  "norway": "Norwegian law",
  "denmark": "Danish law",
  "finland": "Finnish law",
  "brazil": "Brazilian law",
  "uae": "UAE / DIFC law",
  "united arab emirates": "UAE / DIFC law",
  "hong kong": "Hong Kong law",
};

export function MeStep({
  personName,
  personHandle,
  defaultCountry,
  defaultContractLaw,
  defaultCurrency = "GBP",
  defaultTimezone,
}: Props) {
  const [handle, setHandle] = useState(personHandle ?? "");
  const [country, setCountry] = useState(defaultCountry ?? "");
  const [contractLaw, setContractLaw] = useState(defaultContractLaw ?? "");
  const [lawTouched, setLawTouched] = useState(Boolean(defaultContractLaw));
  const [tz] = useState(() => {
    if (defaultTimezone) return defaultTimezone;
    if (typeof Intl !== "undefined") {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      } catch {
        return "UTC";
      }
    }
    return "UTC";
  });

  const handleCountryChange = (val: string) => {
    setCountry(val);
    if (!lawTouched) {
      const clean = val.trim().toLowerCase();
      const suggested = CONTRACT_LAW_MAP[clean];
      if (suggested) {
        setContractLaw(suggested);
      } else if (clean.length > 2) {
        setContractLaw(`${val.trim()} law`);
      }
    }
  };

  return (
    <ActForm action={createCompanyAction} submit="Create your record" tone="dark" className="grid gap-5 max-w-[640px]">
      <input type="hidden" name="kind" value="individual" />

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Your name" hint="As counterparties know you.">
          <Input name="name" required maxLength={120} defaultValue={personName ?? ""} placeholder="e.g. Ada Okafor" />
        </Field>
        <Field label="Username / Handle" hint={`Your public URL: pantara/record/${handle || "your-handle"}`}>
          <Input
            name="handle"
            required
            pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
            defaultValue={personHandle ?? ""}
            placeholder="e.g. ada-okafor"
            onInput={(e) => setHandle(e.currentTarget.value.trim().toLowerCase())}
          />
        </Field>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Country of residence" hint="Where you live and pay taxes.">
          <Input
            name="country"
            maxLength={120}
            value={country}
            placeholder="e.g. United Kingdom"
            onChange={(e) => handleCountryChange(e.currentTarget.value)}
          />
        </Field>
        <Field label="City" hint="City or region where you are based.">
          <Input name="city" maxLength={120} placeholder="e.g. London" />
        </Field>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Contract law" hint="Auto-suggested from country or specified by you.">
          <Input
            name="contractLaw"
            maxLength={120}
            value={contractLaw}
            placeholder="e.g. English law"
            onChange={(e) => {
              setLawTouched(true);
              setContractLaw(e.currentTarget.value);
            }}
          />
        </Field>
        <Field label="Currency" hint="Your primary currency for quotes and invoices.">
          <Select name="currency" defaultValue={defaultCurrency ?? "GBP"}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Timezone" hint="Used for displaying delivery deadlines and schedules.">
        <Input name="timezone" defaultValue={tz} placeholder="e.g. Europe/London" />
      </Field>

      <div className="rounded-[16px] bg-sunk/60 border border-line p-4 grid gap-3">
        <h3 className="text-[12.5px] uppercase tracking-[0.08em] font-bold text-ink-3">Optional Links</h3>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Field label="Personal website" hint="Your portfolio, blog or landing page.">
              <Input name="linkWebsite" type="url" placeholder="https://example.com" />
            </Field>
            <label className="flex items-center gap-2 text-[12px] text-ink-2 cursor-pointer">
              <input type="checkbox" name="linkWebsitePublic" value="true" defaultChecked className="rounded border-line text-brand focus:ring-brand" />
              <span>Public on my record</span>
            </label>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <Field label="X / Twitter" hint="Profile link.">
                <Input name="linkX" type="url" placeholder="https://x.com/username" />
              </Field>
              <label className="flex items-center gap-2 text-[12px] text-ink-2 cursor-pointer">
                <input type="checkbox" name="linkXPublic" value="true" defaultChecked className="rounded border-line text-brand focus:ring-brand" />
                <span>Public on my record</span>
              </label>
            </div>
            <div className="grid gap-1.5">
              <Field label="Other link" hint="GitHub, LinkedIn, or profile.">
                <Input name="linkOther" type="url" placeholder="https://github.com/username" />
              </Field>
              <label className="flex items-center gap-2 text-[12px] text-ink-2 cursor-pointer">
                <input type="checkbox" name="linkOtherPublic" value="true" defaultChecked className="rounded border-line text-brand focus:ring-brand" />
                <span>Public on my record</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[16px] bg-sunk/60 border border-line p-4 grid gap-3">
        <h3 className="text-[12.5px] uppercase tracking-[0.08em] font-bold text-ink-3">Curriculum Vitae (PDF)</h3>
        <Field label="Upload PDF CV" hint="Optional. Upload your resume or CV in PDF format.">
          <input
            type="file"
            name="cvFile"
            accept=".pdf,application/pdf"
            className="block w-full text-[13px] text-ink file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[13px] file:font-semibold file:bg-surface file:text-ink hover:file:bg-brand cursor-pointer"
          />
        </Field>
        <label className="flex items-center gap-2.5 text-[13px] text-ink cursor-pointer pt-1">
          <input type="checkbox" name="cvPublic" value="true" className="rounded border-line text-brand focus:ring-brand" />
          <span>Make CV public on my record (visible only when you choose)</span>
        </label>
      </div>
    </ActForm>
  );
}
