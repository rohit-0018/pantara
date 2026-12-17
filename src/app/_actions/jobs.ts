"use server";
import { attachRaiseDocument, removeRaiseDocument } from "@/modules/jobs/acts/raise-docs";
import { setPipeline } from "@/modules/jobs/acts/pipeline";
import { setAccess } from "@/modules/jobs/acts/access";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { bodyFrom, deadlineIn } from "@/modules/jobs/form";
import { enter, withdrawEntry, pickWinner } from "@/modules/jobs/acts/competition";
import { post, saveDraft, deleteDraft, edit, withdraw, repost, saveTemplate, deleteTemplate, postFromTemplate } from "@/modules/jobs/acts/post";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function postAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  if (d.get("intent") === "draft") return saveDraftAction(_, d); // the draft button sits inside the job form, so it carries every field
  const body = bodyFrom(d);
  if (body.price === "x") return { ok: false, refused: true, says: "price: write a number with up to two decimals, like 1250 or 1250.50", code: "input", field: "price" };
  // "Offer it to one company instead": a handle typed in the form names the one company it goes to, never the open market (26 C-11; SPEC L149)
  const named = opt(d, "inviteCompany");
  const inviteCompanyId = named ? await companyIdOf(named) : body.inviteCompanyId;
  if (named && !inviteCompanyId) return { ok: false, refused: true, says: "No company answers to that handle. It is on their record page, after the @.", code: "no-company", field: "inviteCompany" };
  // where it is offered first (Checklist 49-51) and a supplier the owner already uses (Checklist 55); boxes left unticked send nothing
  const route = d.get("routeForm") ? { teamFirst: d.get("routeTeam") === "on", knownFirst: d.get("routeKnown") === "on", movesOn: d.get("routeMovesOn") === "on" } : undefined;
  const supplierEmail = opt(d, "supplierEmail");
  return post({ ...body, inviteCompanyId: inviteCompanyId ?? undefined, deadline: await deadlineIn(d), draftId: opt(d, "draftId"), templateId: opt(d, "templateId"), projectId: opt(d, "projectId"), competition: d.get("competition") === "on", route, supplier: supplierEmail ? { email: supplierEmail, name: opt(d, "supplierName") } : undefined });
}
export async function saveDraftAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const body = bodyFrom(d);
  return saveDraft({ draftId: opt(d, "draftId"), body: { ...body, price: str(d, "price") ?? "" } });
}
export async function deleteDraftAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteDraft({ draftId: str(d, "draftId") }); }
export async function editAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const body = bodyFrom(d);
  if (body.price === "x") return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input", field: "price" };
  return edit({ ...body, deadline: await deadlineIn(d), jobId: str(d, "jobId") });
}
export async function withdrawAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdraw({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function repostAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const criteria = d.getAll("criteria").flatMap((v) => String(v).split("\n")).map((t) => t.trim()).filter(Boolean).map((text) => ({ text })); // one per line (review 23 R-5)
  return repost({ jobId: str(d, "jobId"), deadline: await deadlineIn(d), criteria: criteria.length ? criteria : undefined });
}
export async function saveTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return saveTemplate({ jobId: str(d, "jobId"), name: str(d, "name") }); }
export async function deleteTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteTemplate({ templateId: str(d, "templateId") }); }
export async function postFromTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const price = opt(d, "price"); const minor = price ? toMinor(price) : undefined;
  return postFromTemplate({ templateId: str(d, "templateId"), deadline: await deadlineIn(d), price: minor === null ? "x" : minor?.toString() });
}

// ── the moves a job allows; the same actions serve /jobs/[code] and /work (SPEC §The work list · 5, U2) ──
import { accept, counterOffer, decideCounterOffer, withdrawCounterOffer, invite, respondToInvitation } from "@/modules/jobs/acts/accept";
import { ask, answer } from "@/modules/jobs/acts/questions";
import { cancelJob, cancelTogether } from "@/modules/jobs/acts/cancel";
import { handBack, takeBack, proposeHandOn, decideHandOn, respondToHandOn, withdrawHandOn, deliver, confirm, dispute, tickCriterion } from "@/modules/jobs/acts/move";
import { saveJob, unsaveJob, saveSearch, deleteSearch } from "@/modules/jobs/acts/saved";
import { reportRaise } from "@/modules/jobs/acts/report-raise";
import { rateRaise } from "@/modules/jobs/acts/rate-raise";
import { askChange, decideChange, withdrawChange } from "@/modules/jobs/acts/changes";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

export async function acceptAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return accept({ jobId: str(d, "jobId"), note: opt(d, "note") }); }
export async function counterOfferAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const price = opt(d, "price"); const minor = price ? toMinor(price) : undefined;
  if (minor === null) return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input", field: "price" };
  return counterOffer({ jobId: str(d, "jobId"), price: minor?.toString(), deadline: await deadlineIn(d), note: opt(d, "note") });
}
// a taken job's terms changed by both sides (Checklist 14): blank fields stay as they are
export async function askChangeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const price = opt(d, "price"); const minor = price ? toMinor(price) : undefined;
  if (minor === null) return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input", field: "price" };
  const list = opt(d, "criteria")?.split(/\r?\n/).map((t) => t.trim()).filter(Boolean);
  return askChange({ jobId: str(d, "jobId"), price: minor?.toString(), deadline: await deadlineIn(d), criteria: list?.length ? list.map((text) => ({ text })) : undefined, note: opt(d, "note") });
}
export async function decideChangeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideChange({ changeId: str(d, "changeId"), agree: str(d, "decision") === "agree" }); }
export async function withdrawChangeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdrawChange({ changeId: str(d, "changeId") }); }
export async function decideCounterOfferAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideCounterOffer({ offerId: str(d, "offerId"), decision: str(d, "decision") }); }
export async function withdrawCounterOfferAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdrawCounterOffer({ offerId: str(d, "offerId") }); }
export async function inviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); { const companyId = await companyIdOf(str(d, "companyId")); return companyId ? invite({ jobId: str(d, "jobId"), companyId }) : NO_COMPANY; } }
export async function respondInvitationAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return respondToInvitation({ invitationId: str(d, "invitationId"), decision: str(d, "decision") }); }
export async function askAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return ask({ jobId: str(d, "jobId"), body: str(d, "body") }); }
export async function answerAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return answer({ questionId: str(d, "questionId"), answer: str(d, "answer") }); }
export async function cancelJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return cancelJob({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function cancelTogetherAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return cancelTogether({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function takeBackAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return takeBack({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function handBackAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return handBack({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function proposeHandOnAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); { const toCompanyId = await companyIdOf(str(d, "toCompanyId")); return toCompanyId ? proposeHandOn({ jobId: str(d, "jobId"), toCompanyId, reason: str(d, "reason") }) : NO_COMPANY; } }
export async function decideHandOnAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideHandOn({ handOnId: str(d, "handOnId"), decision: str(d, "decision") }); }
export async function respondHandOnAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return respondToHandOn({ handOnId: str(d, "handOnId"), decision: str(d, "decision") }); }
export async function withdrawHandOnAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdrawHandOn({ handOnId: str(d, "handOnId") }); }
export async function deliverAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deliver({ jobId: str(d, "jobId"), note: opt(d, "note"), link: opt(d, "link"), file: await fileOf(d, "file") }); }
export async function tickCriterionAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return tickCriterion({ jobId: str(d, "jobId"), criterion: Number(str(d, "criterion")), on: str(d, "on") === "1" }); }
export async function confirmAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirm({ jobId: str(d, "jobId"), note: opt(d, "note") }); }
export async function disputeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return dispute({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function saveJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return saveJob({ jobId: str(d, "jobId") }); }
/** A checked investor reports a deceiving raise (Capital Tab "Reviews and reports"); the button is the frontend's. */
export async function reportRaiseAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reportRaise({ jobId: str(d, "jobId"), reason: str(d, "reason") }); }
export async function rateRaiseAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return rateRaise({ jobId: str(d, "jobId"), verdict: str(d, "verdict") as "neutral", comment: str(d, "comment") }); }
export async function unsaveJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unsaveJob({ jobId: str(d, "jobId") }); }
export async function saveSearchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const params = Object.fromEntries(["q", "field", "priceMin", "priceMax", "currency", "paymentKind", "state", "dueBefore"].map((k) => [k, opt(d, k)]).filter(([, v]) => v));
  return saveSearch({ name: str(d, "name"), params });
}
export async function deleteSearchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteSearch({ searchId: str(d, "searchId") }); }

const NO_COMPANY: Outcome = { ok: false, refused: true, says: "No company answers to that handle. It is on their record page, after the @.", code: "no-company" };
async function companyIdOf(v: string | undefined): Promise<string | null> { const { companyIdFromHandleOrId } = await import("@/modules/companies/queries"); return companyIdFromHandleOrId(v); }

export async function enterAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return enter({ jobId: str(d, "jobId"), body: str(d, "body"), link: str(d, "link") }); }
export async function withdrawEntryAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdrawEntry({ entryId: str(d, "entryId") }); }
export async function pickWinnerAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return pickWinner({ jobId: str(d, "jobId"), entryId: str(d, "entryId") }); }
async function fileOf(d: FormData, k: string): Promise<Buffer | undefined> {
  const f = d.get(k);
  return f instanceof File && f.size > 0 ? Buffer.from(await f.arrayBuffer()) : undefined;
}
/** A raise's document from its page (0116): the pitch deck, financials, cap table or another, as a PDF or a picture. */
export async function attachRaiseDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return attachRaiseDocument({ jobId: str(d, "jobId"), kind: str(d, "kind"), title: str(d, "title"), file: await fileOf(d, "file") });
}
export async function removeRaiseDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeRaiseDocument({ documentId: str(d, "documentId") }); }
/** An investor's own pipeline on a raise (0118, Investor Pro): stage, note, reminder day. */
export async function setPipelineAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return setPipeline({ jobId: str(d, "jobId"), stage: str(d, "stage"), note: opt(d, "note") ?? "", remindOn: opt(d, "remindOn") ?? null });
}

// ── routing (Checklist 49-51) and suppliers brought in (Checklist 55) ──
import { reroute, setRouting, setWorksIn, takeForTeam, teamDone } from "@/modules/jobs/acts/route";
import { inviteSupplier, claimSupplier } from "@/modules/jobs/acts/supplier";
export async function rerouteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const named = opt(d, "company");
  const companyId = named ? await companyIdOf(named) : undefined;
  if (named && !companyId) return { ok: false, refused: true, says: "No company answers to that handle. It is on their record page, after the @.", code: "no-company", field: "company" };
  return reroute({ jobId: str(d, "jobId"), to: str(d, "to"), companyId: companyId ?? undefined, movesOn: d.get("movesOnForm") ? d.get("movesOn") === "on" : undefined });
}
export async function setRoutingAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setRouting({ teamFirst: d.get("teamFirst") === "on", knownFirst: d.get("knownFirst") === "on", movesOn: d.get("movesOn") === "on" }); }
export async function setWorksInAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setWorksIn({ personId: str(d, "personId"), fields: d.getAll("fields").map(String).filter(Boolean) }); }
export async function takeForTeamAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return takeForTeam({ jobId: str(d, "jobId") }); }
export async function teamDoneAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return teamDone({ jobId: str(d, "jobId") }); }
export async function inviteSupplierAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return inviteSupplier({ jobId: str(d, "jobId"), email: str(d, "email"), name: opt(d, "name") }); }
export async function claimSupplierAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return claimSupplier({ token: str(d, "token") }); }
/** The access lines on the job page's "Ready to work" panel: each line's words, its connection and whether it is given; "none" says nothing is needed. */
export async function setAccessAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  if (d.get("none") === "on") return setAccess({ jobId: str(d, "jobId"), lines: [] });
  const what = d.getAll("what").map((v) => String(v).trim()).slice(0, 8), conn = d.getAll("connector").map(String), given = new Set(d.getAll("given").map(String));
  const extra = opt(d, "add")?.trim();
  const lines = what.flatMap((w, i) => (w ? [{ what: w, connector: conn[i] === "google" || conn[i] === "x" ? (conn[i] as "google" | "x") : null, given: given.has(String(i)) }] : []));
  return setAccess({ jobId: str(d, "jobId"), lines: extra ? [...lines, { what: extra, connector: null, given: d.get("addGiven") === "on" }] : lines });
}
