"use server";
// The questions after joining (src/modules/accounts/onboarding.ts; client call 2026-10-19, items 16 and 24). Each step is answered by
// the act that already owns its data, so the rules (who may edit the company, list sizes) are the same as in Settings; a step then
// moves on to the next one, and the last one finishes.
import "@/registry/jobs";
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { viewer } from "@/core/session";
import { setFields, updateCompany } from "@/modules/companies/acts/company";
import { saveSocialCard } from "@/modules/accounts/acts/cards";
import { finishOnboarding } from "@/modules/accounts/acts/onboarding";
import { seeTour } from "@/modules/accounts/acts/tour";
import { fieldsOf } from "@/modules/companies/queries";
import { socialCardOf } from "@/modules/accounts/queries";
import { listFrom, audiences } from "@/modules/accounts/cards";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");
/** On to the next step, or done after the last: the step's own reply is kept, only its address changes. */
async function onward(out: Outcome, d: FormData): Promise<Outcome> {
  if (!out.ok) return out;
  const next = str(d, "next");
  if (next) return { ...out, href: `/start?step=${encodeURIComponent(next)}` };
  return finishOnboarding({ skipped: false });
}

export async function onboardWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const actor = await viewer();
  const wanted = actor?.companyId ? (await fieldsOf(actor.companyId)).wanted : [];
  const out = await setFields({ worked: d.getAll("worked").map(String), wanted });
  if (!out.ok) return out;
  const trade = str(d, "trade");
  return onward(trade ? await updateCompany({ trade }) : out, d);
}

/** Starts the social card, or adds to it: what is already there is kept, and every item keeps who sees it. */
export async function onboardLifeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const actor = await viewer();
  const had = actor ? await socialCardOf(actor.personId) : null;
  const out = await saveSocialCard({
    line: str(d, "line") || had?.line || undefined, place: had?.place || undefined,
    hobbies: listFrom(str(d, "hobbies")).length ? listFrom(str(d, "hobbies")) : had?.hobbies ?? [],
    causes: listFrom(str(d, "causes")).length ? listFrom(str(d, "causes")) : had?.causes ?? [],
    charities: had?.charities ?? [], goals: had?.goals ?? [], shown: audiences(had?.shown),
  });
  return onward(out, d);
}

/** The company's location when the person may edit it; otherwise the "Where I am" on their own social card. */
export async function onboardPlaceAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const place = str(d, "place");
  if (!place) return onward({ ok: true, says: "Skipped." }, d);
  if (str(d, "on") === "company") return onward(await updateCompany({ location: place }), d);
  const actor = await viewer();
  const had = actor ? await socialCardOf(actor.personId) : null;
  return onward(await saveSocialCard({ ...(had ?? {}), line: had?.line ?? undefined, place, shown: audiences(had?.shown) }), d);
}

export async function skipOnboardingAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return finishOnboarding({ skipped: true }); }

/** The tour offered itself (accounts/ui/tour): kept on the person, so it never offers itself to them again. */
export async function seeTourAction(): Promise<Outcome> { return seeTour({}); }
