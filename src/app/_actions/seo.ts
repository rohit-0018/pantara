"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import { viewer } from "@/core/session";
import { promptIdeas } from "@/modules/seo/ai-suggest";
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { scan, postProposed } from "@/modules/seo/acts/scan";
import { watchSite } from "@/modules/seo/acts/watch";
import { businessCheck } from "@/modules/seo/acts/check";
import { setBrands, addPrompt, editPrompt, retirePrompt, runAnswers, setWeekly, createBrandProject, markDone, trackCompetitor, setFacts, shareRun, unshareRun } from "@/modules/seo/acts/ai";
import { chooseGoogleData, syncGoogleData, disconnectGoogleData } from "@/modules/seo/acts/first-party";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function scanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return scan({ site: str(d, "site"), markets: (str(d, "markets") ?? "").split(",").map((s) => s.trim()).filter(Boolean) }); }
export async function postProposedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const minor = toMinor(str(d, "price") ?? "");
  if (minor === null) return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input", field: "price" };
  return postProposed({ scanId: str(d, "scanId"), seqs: d.getAll("seqs").map(Number).filter(Number.isInteger), price: minor.toString() });
}
export async function watchSiteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return watchSite({ site: str(d, "site"), on: str(d, "on") ?? "0" }); }
const commas = (v: string | undefined) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
/** competitors arrive one a line, "name, website, website": the first part is the name, any part that reads as a site is a website */
const rivals = (v: string | undefined) => (v ?? "").split("\n").map((l) => commas(l)).filter((p) => p.length).slice(0, 9)
  .map(([name, ...rest]) => ({ name: name!, domains: rest.filter((x) => /\.[a-z]{2,}/i.test(x)), aliases: rest.filter((x) => !/\.[a-z]{2,}/i.test(x)) }));
/** The brand project a form works in (owner 2026-11-28: several brands); none sent is the company's first. */
const pid = (d: FormData) => { const v = String(d.get("projectId") ?? ""); return /^[0-9a-f-]{36}$/.test(v) ? v : undefined; };

export async function setBrandsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return setBrands({ projectId: pid(d), target: { name: str(d, "name"), domains: commas(str(d, "domains")), aliases: commas(str(d, "aliases")) }, competitors: rivals(str(d, "competitors")) });
}
export async function addPromptAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addPrompt({ projectId: pid(d), suggested: d.get("suggested") === "1", text: str(d, "text"), topic: str(d, "topic") ?? "", funnel: (str(d, "funnel") ?? "") as never }); }
export async function editPromptAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return editPrompt({ promptId: str(d, "promptId"), text: str(d, "text") }); }
export async function retirePromptAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return retirePrompt({ promptId: str(d, "promptId") }); }
export async function runAnswersAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return runAnswers({ projectId: pid(d), repeats: str(d, "repeats") ?? "1" }); }
export async function setWeeklyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setWeekly({ projectId: pid(d), on: str(d, "on") ?? "0", repeats: str(d, "repeats") ?? "1" }); }
export async function createBrandProjectAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return createBrandProject({ name: str(d, "name"), market: str(d, "market") ?? "" }); }
export async function markDoneAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return markDone({ runId: str(d, "runId"), key: str(d, "key"), title: str(d, "title"), prompts: d.getAll("prompt").map(String).filter(Boolean) });
}
export async function shareRunAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return shareRun({ runId: str(d, "runId") }); }
export async function unshareRunAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unshareRun({ runId: str(d, "runId") }); }
export async function trackCompetitorAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return trackCompetitor({ projectId: pid(d), name: str(d, "name") }); }
export async function setFactsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setFacts({ projectId: pid(d), facts: str(d, "facts") ?? "" }); }
/** Pantara AI's suggested questions for a brand (G9): a read with a model call, nothing saved; the member adds the ones it wants. */
export async function suggestPromptsAction(projectId: string) {
  const actor = await viewer();
  if (!actor?.companyId || !/^[0-9a-f-]{36}$/.test(projectId)) return { ok: false as const, says: "Sign in as a company first." };
  return promptIdeas(actor.companyId, actor.personId, projectId);
}

// GEO first-party data (GEO spec §26): the company's Search Console site and GA4 property; "" in a select is "do not read it"
export async function chooseGoogleDataAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return chooseGoogleData({ site: str(d, "site") || null, property: str(d, "property") || null });
}
export async function syncGoogleDataAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return syncGoogleData({}); }
export async function disconnectGoogleDataAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disconnectGoogleData({}); }
/** Checklist 25: the business check, its first one free. */
export async function businessCheckAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return businessCheck({ site: str(d, "site") }); }
