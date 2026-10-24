"use server";
// Stage 3 after joining: yourself or a company, then its details; each goes on to sectors (Kirill 2026-10-21).
import "@/registry/jobs";
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { createCompany } from "@/modules/companies/acts/create";
import { requestToJoin, decideJoinRequest } from "@/modules/companies/acts/join-requests";
import { updateCompany } from "@/modules/companies/acts/company";
import { updateSettings, updateProfile, addSocialLink } from "@/modules/accounts/acts/settings";
import { uploadDocument } from "@/modules/records/acts/documents";
import { CONTRACT_LAWS, type ContractLaw } from "@/modules/accounts/schema";

const NEXT = "/start?step=intent"; // the optional questions follow the required one (Rohit 2026-10-24)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");
const opt = (d: FormData, k: string) => str(d, k) || undefined;
const onward = (out: Outcome): Outcome => (out.ok ? { ...out, href: NEXT } : out);

/** A suggested law from the country typed, when none was picked. */
const LAW_OF: [RegExp, ContractLaw][] = [[/^(uk|gb|united kingdom|england|wales|scotland|great britain|britain)$/i, "england-wales"], [/^(us|usa|united states|united states of america|america)$/i, "delaware"], [/^singapore$/i, "singapore"], [/^(switzerland|ch|schweiz|suisse|svizzera)$/i, "switzerland"]];
const lawFor = (country: string): ContractLaw | undefined => LAW_OF.find(([re]) => re.test(country.trim()))?.[1]; // a country we cannot place gets no law, never a guessed one

export async function onboardWhoAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const who = str(d, "who");
  if (who === "me") { const out = await createCompany({ kind: "individual" }); return out.ok || out.code === "already-member" ? { ok: true, says: out.ok ? out.says : "Your record is set.", href: "/start?step=me" } : out; }
  if (who === "company") return { ok: true, says: "Tell us about the company.", href: "/start?step=company" };
  if (who === "find") return { ok: true, says: "Find your company.", href: "/start?step=find" };
  return { ok: false, says: "Pick one of the three.", code: "input" } as Outcome;
}

export async function onboardMeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const country = str(d, "country");
  const law = str(d, "contractLaw");
  const contractLaw = (law in CONTRACT_LAWS ? law : country ? lawFor(country) : undefined) as ContractLaw | undefined;
  const set = await updateSettings({ timezone: opt(d, "timezone"), currency: opt(d, "currency") as "GBP" | undefined, country: country || undefined, contractLaw });
  if (!set.ok) return set;
  const city = str(d, "city");
  if (city) { const out = await updateCompany({ location: city }); if (!out.ok) return out; }
  const headline = str(d, "headline");
  if (headline) { const out = await updateProfile({ name: undefined, headline }); if (!out.ok) return out; }
  // links show on the public record only when the person says so; otherwise they stay on the person, off the record
  const shown = d.get("linksPublic") === "on";
  for (const kind of ["website", "x", "linkedin", "other"] as const) {
    const url = str(d, `link_${kind}`);
    if (url) { const out = await addSocialLink({ kind, url, onCompany: shown }); if (!out.ok) return out; }
  }
  const cv = d.get("cv");
  if (cv instanceof File && cv.size > 0) {
    const out = await uploadDocument({ kind: "other", title: "CV", file: Buffer.from(await cv.arrayBuffer()) });
    if (!out.ok) return out;
  }
  return onward({ ok: true, says: "Saved. You can change any of it in Settings." } as Outcome);
}

export async function onboardCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const unregistered = d.get("notRegistered") === "on";
  return onward(await createCompany({
    kind: "company", name: opt(d, "name"), handle: opt(d, "handle"), registeredIn: opt(d, "registeredIn"), website: opt(d, "website"),
    registrationNumber: unregistered ? undefined : opt(d, "registrationNumber"), registrationPending: unregistered, size: opt(d, "size") as "1" | undefined,
  }));
}

export async function onboardFindAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const asked = await requestToJoin({ companyId: opt(d, "companyId"), typedName: opt(d, "typedName"), typedWebsite: opt(d, "typedWebsite") });
  if (!asked.ok) return asked;
  await createCompany({ kind: "individual" }); // "they stay as individual until owner accepts" (Kirill 2026-10-21, stage 3); a refusal here never undoes the request
  return onward(asked);
}

export async function decideJoinRequestAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return decideJoinRequest({ requestId: str(d, "requestId"), accept: str(d, "decision") === "accept", role: (opt(d, "role") ?? "manager") as "manager" });
}
