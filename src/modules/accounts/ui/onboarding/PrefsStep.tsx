// Stage 5 · what is worth it (Kirill 2026-10-21): the smallest job and what besides money for those who do work; the cheque for funders.
import { ActForm } from "@/ui/ActForm";
import { Field, Select } from "@/ui/prim";
import { CURRENCIES, fmt } from "@/core/money";
import { MIN_JOB, ACCEPT_KINDS, CHEQUE_BANDS } from "../../wants";
import { Tick, Ticks } from "./Tick";
import { onboardPrefsAction } from "@/app/_actions/onboarding-wants";

type Had = { intents: string[]; min_job_minor: bigint | null; min_job_currency: string | null; accept_kinds: string[]; cheque_band: string | null } | null;

export function PrefsStep({ next, submit, had, currency }: { next: string; submit: string; had: Had; currency: string }) {
  const ticked = new Set(had?.intents ?? []);
  const funds = ticked.has("fund");
  const works = ticked.has("do") || (!funds && !ticked.has("need"));
  const cur = had?.min_job_currency ?? currency;
  const min = had?.min_job_minor ? Number(had.min_job_minor / 100n) : 0;
  return (
    <ActForm action={onboardPrefsAction} submit={submit} tone="dark" className="grid gap-6">
      <input type="hidden" name="next" value={next} />
      {!works && !funds && <p className="text-[14px] text-ink-2">Nothing to set here for posting work. Next shows what Pantara has for you.</p>}
      {works && (
        <div className="grid gap-4">
          <input type="hidden" name="shown" value="work" />
          <fieldset className="grid gap-2">
            <legend className="text-[17px] font-bold mb-1">Smallest job worth your time?</legend>
            <div className="flex flex-wrap gap-2">
              {MIN_JOB.map((m) => (
                <label key={m} className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-[13.5px] font-semibold has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:checked]:border-transparent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
                  <input type="radio" name="min_job" value={String(m)} defaultChecked={m === min} className="sr-only" />{m === 0 ? "Any" : `${fmt(BigInt(m) * 100n, cur).replace(/\.00$/, "")}+`}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="In"><Select name="min_job_currency" defaultValue={cur}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Ticks legend="Besides money, what would you accept?">{ACCEPT_KINDS.map((k) => <Tick key={k.id} name="accept_kinds" value={k.id} label={k.label} on={had?.accept_kinds.includes(k.id)} />)}</Ticks>
        </div>
      )}
      {funds && (
        <fieldset className="grid gap-2">
          <input type="hidden" name="shown" value="fund" />
          <legend className="text-[17px] font-bold mb-1">What size of cheque do you usually write?</legend>
          <div className="flex flex-wrap gap-2">
            {CHEQUE_BANDS.map((b) => (
              <label key={b.id} className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-[13.5px] font-semibold has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:checked]:border-transparent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
                <input type="radio" name="cheque_band" value={b.id} defaultChecked={had?.cheque_band === b.id} className="sr-only" />{b.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </ActForm>
  );
}
