// Question 4 · what is worth it (Kirill 2026-10-21; client checklist, item 80.4): the smallest job for those who do work, the cheque size and
// stage for investors, and the monthly budget for outside work for owners.
import { ActForm } from "@/ui/ActForm";
import { Field, Select } from "@/ui/prim";
import { CURRENCIES, fmt } from "@/core/money";
import { MIN_JOB, ACCEPT_KINDS, CHEQUE_BANDS, FUND_STAGES, MONTHLY_BUDGET, rolesOf } from "../../wants";
import { Tick, Ticks } from "./Tick";
import { onboardPrefsAction } from "@/app/_actions/onboarding-wants";

type Had = { intents: string[]; min_job_minor: bigint | null; min_job_currency: string | null; accept_kinds: string[]; cheque_band: string | null; fund_stages: string[]; monthly_budget_minor?: bigint | null; monthly_budget_currency?: string | null } | null;

export function PrefsStep({ next, submit, had, currency }: { next: string; submit: string; had: Had; currency: string }) {
  const role = rolesOf(had?.intents ?? []);
  const funds = role.investor, works = role.worker, owns = role.owner;
  const cur = had?.min_job_currency ?? currency;
  const bcur = had?.monthly_budget_currency ?? currency;
  const budget = had?.monthly_budget_minor ? Number(had.monthly_budget_minor / 100n) : 0;
  const min = had?.min_job_minor ? Number(had.min_job_minor / 100n) : 0;
  return (
    <ActForm action={onboardPrefsAction} submit={submit} tone="dark" className="grid gap-6">
      <input type="hidden" name="next" value={next} />
      {owns && (
        <div className="grid gap-4">
          <input type="hidden" name="shown" value="budget" />
          <fieldset className="grid gap-2">
            <legend className="text-[17px] font-bold mb-1">About how much a month will you spend on outside work?</legend>
            <div className="flex flex-wrap gap-2">
              {MONTHLY_BUDGET.map((m) => (
                <label key={m} className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-[13.5px] font-semibold has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:checked]:border-transparent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
                  <input type="radio" name="monthly_budget" value={String(m)} defaultChecked={m === budget} className="sr-only" />{m === 0 ? "Not sure yet" : `${fmt(BigInt(m) * 100n, bcur).replace(/\.00$/, "")}+`}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="In"><Select name="monthly_budget_currency" defaultValue={bcur}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        </div>
      )}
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
      {funds && <Ticks legend="At what stage">{FUND_STAGES.map((st) => <Tick key={st} name="fund_stages" value={st} label={st} on={had?.fund_stages.includes(st)} />)}</Ticks>}
    </ActForm>
  );
}
