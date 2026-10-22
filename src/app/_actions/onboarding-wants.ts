"use server";
// Kirill's onboarding questions (2026-10-21, stages 2, 4 and 5): each step saves its part through accounts.savePreferences, then moves on.
import "@/registry/jobs";
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { toMinor } from "@/core/money";
import { savePreferences, type Preferences } from "@/modules/accounts/acts/preferences";
import { finishOnboarding } from "@/modules/accounts/acts/onboarding";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");
const all = (d: FormData, k: string) => d.getAll(k).map(String);

async function saveThenOn(input: Preferences, d: FormData): Promise<Outcome> {
  const out = await savePreferences(input);
  if (!out.ok) return out;
  const next = str(d, "next");
  return next ? { ...out, href: `/start?step=${encodeURIComponent(next)}` } : finishOnboarding({ skipped: false });
}

export async function onboardIntentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return saveThenOn({ intents: all(d, "intents") as Preferences["intents"], intent_note: str(d, "intent_note"), intent_other: str(d, "intent_other") }, d);
}

/** Only the parts the step showed are saved, so a doer's sectors are not wiped by a funder's step. */
export async function onboardSectorsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const shown = new Set(all(d, "shown"));
  return saveThenOn({
    ...(shown.has("sectors") ? { sectors: all(d, "sectors"), subsectors: all(d, "subsectors") } : {}),
    ...(shown.has("need") ? { need_note: str(d, "need_note") } : {}),
    ...(shown.has("fund") ? { fund_stages: all(d, "fund_stages") as Preferences["fund_stages"], fund_industries: all(d, "fund_industries") } : {}),
  }, d);
}

export async function onboardPrefsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const shown = new Set(all(d, "shown"));
  const min = str(d, "min_job");
  return saveThenOn({
    ...(shown.has("work") ? {
      min_job_minor: min && min !== "0" ? toMinor(min) : null, min_job_currency: (str(d, "min_job_currency") || null) as Preferences["min_job_currency"],
      accept_kinds: all(d, "accept_kinds") as Preferences["accept_kinds"],
    } : {}),
    ...(shown.has("fund") ? { cheque_band: (str(d, "cheque_band") || null) as Preferences["cheque_band"] } : {}),
  }, d);
}

export async function finishOnboardingAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return finishOnboarding({ skipped: false }); }
