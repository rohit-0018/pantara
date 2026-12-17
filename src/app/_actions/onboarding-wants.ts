"use server";
// Kirill's onboarding questions (2026-10-21, stages 2, 4 and 5): each step saves its part through accounts.savePreferences, then moves on.
import "@/registry/jobs";
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { toMinor } from "@/core/money";
import { savePreferences, type Preferences } from "@/modules/accounts/acts/preferences";
import { finishOnboarding } from "@/modules/accounts/acts/onboarding";
import { setIndustries } from "@/modules/companies/acts/industry";
import { setFields } from "@/modules/companies/acts/company";
import { fieldsOf } from "@/modules/companies/queries";
import { preferencesOf } from "@/modules/accounts/queries";
import { rolesOf } from "@/modules/accounts/wants";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");
const all = (d: FormData, k: string) => d.getAll(k).map(String);

async function saveThenOn(input: Preferences, d: FormData, saved?: Outcome): Promise<Outcome> {
  const out = saved ?? await savePreferences(input);
  if (!out.ok) return out;
  const next = str(d, "next");
  return next ? { ...out, href: `/start?step=${encodeURIComponent(next)}` } : finishOnboarding({ skipped: false });
}

export async function onboardIntentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return saveThenOn({ intents: all(d, "intents") as Preferences["intents"], intent_note: str(d, "intent_note"), intent_other: str(d, "intent_other") }, d);
}

/** Only the parts the step showed are saved, so a worker's fields are not wiped by an investor's step. An owner's industry and a worker's
 *  fields also go where they live (the company's industry, its fields of work) when the person may edit the company (item 80.3). */
export async function onboardSectorsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const shown = new Set(all(d, "shown"));
  const main = str(d, "industry_main"), more = all(d, "industry_more").filter((x) => x && x !== main), other = str(d, "industry_other");
  const out = await savePreferences({
    ...(shown.has("industry") ? { industries: [main, ...more].filter(Boolean), industry_other: other } : {}),
    ...(shown.has("sectors") ? { sectors: all(d, "sectors") } : {}),
    ...(shown.has("need") ? { need_note: str(d, "need_note") } : {}),
    ...(shown.has("fund") ? { fund_industries: all(d, "fund_industries") } : {}),
  });
  if (!out.ok) return out;
  const actor = await viewer();
  const editsCompany = !!actor?.companyId && allowed(actor, "company.record", null).ok;
  if (editsCompany && shown.has("industry") && (main || other)) { const r = await setIndustries({ main: main || undefined, more, other: other || undefined }); if (!r.ok) return r; }
  if (editsCompany && shown.has("sectors") && all(d, "sectors").length) {
    const had = await fieldsOf(actor!.companyId!);
    const r = await setFields({ worked: all(d, "sectors"), wanted: had.wanted });
    if (!r.ok) return r;
  }
  return saveThenOn({}, d, out);
}

export async function onboardPrefsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const shown = new Set(all(d, "shown"));
  const min = str(d, "min_job"), budget = str(d, "monthly_budget");
  return saveThenOn({
    ...(shown.has("work") ? {
      min_job_minor: min && min !== "0" ? toMinor(min) : null, min_job_currency: (str(d, "min_job_currency") || null) as Preferences["min_job_currency"],
      accept_kinds: all(d, "accept_kinds") as Preferences["accept_kinds"],
    } : {}),
    ...(shown.has("fund") ? { cheque_band: (str(d, "cheque_band") || null) as Preferences["cheque_band"], fund_stages: all(d, "fund_stages") as Preferences["fund_stages"] } : {}),
    // "not sure yet" is an answer too: a nought, so the question is not asked again
    ...(shown.has("budget") ? { monthly_budget_minor: budget ? toMinor(budget) : 0n, monthly_budget_currency: (str(d, "monthly_budget_currency") || null) as Preferences["monthly_budget_currency"] } : {}),
  }, d);
}

/** Owners go straight on to the free business check (item 81); everyone else home. */
export async function finishOnboardingAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const actor = await viewer();
  const owner = actor ? rolesOf((await preferencesOf(actor.personId))?.intents ?? []).owner && !!actor.companyId : false;
  return finishOnboarding({ skipped: false, to: owner ? "/seo/check" : "/" });
}
