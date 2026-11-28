"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { scan, postProposed } from "@/modules/seo/acts/scan";
import { setBrands, addPrompt, editPrompt, retirePrompt, runAnswers, setWeekly, createBrandProject, markDone, shareRun, unshareRun } from "@/modules/seo/acts/ai";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function scanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return scan({ site: str(d, "site"), markets: (str(d, "markets") ?? "").split(",").map((s) => s.trim()).filter(Boolean) }); }
export async function postProposedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const minor = toMinor(str(d, "price") ?? "");
  if (minor === null) return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input", field: "price" };
  return postProposed({ scanId: str(d, "scanId"), seqs: d.getAll("seqs").map(Number).filter(Number.isInteger), price: minor.toString() });
}
const commas = (v: string | undefined) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
/** competitors arrive one a line, "name, website, website": the first part is the name, any part that reads as a site is a website */
const rivals = (v: string | undefined) => (v ?? "").split("\n").map((l) => commas(l)).filter((p) => p.length).slice(0, 9)
  .map(([name, ...rest]) => ({ name: name!, domains: rest.filter((x) => /\.[a-z]{2,}/i.test(x)), aliases: rest.filter((x) => !/\.[a-z]{2,}/i.test(x)) }));
/** The brand project a form works in (owner 2026-11-28: several brands); none sent is the company's first. */
const pid = (d: FormData) => { const v = String(d.get("projectId") ?? ""); return /^[0-9a-f-]{36}$/.test(v) ? v : undefined; };

export async function setBrandsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return setBrands({ projectId: pid(d), target: { name: str(d, "name"), domains: commas(str(d, "domains")), aliases: commas(str(d, "aliases")) }, competitors: rivals(str(d, "competitors")) });
}
export async function addPromptAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addPrompt({ projectId: pid(d), text: str(d, "text"), topic: str(d, "topic") ?? "", funnel: (str(d, "funnel") ?? "") as never }); }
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

