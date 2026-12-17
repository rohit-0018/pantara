"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { create, updateBrief, fromPlan, addJob, removeJob, reorder, setDependency, removeDependency, inviteCompany, respondToInvite } from "@/modules/projects/acts/project";
import { addDocument, removeDocument } from "@/modules/projects/acts/documents";
import { deleteProject } from "@/modules/projects/acts/delete";
import { setPot, removePot, undoPotChange, setManagerLimit, keepPot, dismissSwitchIdea } from "@/modules/projects/acts/pots";
import { setRule, switchRule, removeRule, putOffRuleWork, undoRuleChange } from "@/modules/projects/acts/rules";
import { postRuleWork } from "@/modules/studio/acts/rules";
import { toMinor } from "@/core/money";
import { percentToBp } from "@/core/cashflow";
import { setEstimates, setPlanResult } from "@/modules/projects/acts/money-profit";
import { editVentureBrief, decideVentureBrief, setProjectInstructions } from "@/modules/projects/acts/venture-brief";
import { fillVentureBrief } from "@/modules/projects/acts/brief-fill";
import { SHAREABLE, type Shareable } from "@/modules/projects/venture";
const isShareable = (s: string): s is Shareable => (SHAREABLE as readonly string[]).includes(s);
import { addSold, removeSold } from "@/modules/projects/acts/sold";
import { editRows } from "@/modules/studio/acts/plan";
import { opFrom, opFor } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

// the existing-business step's fields are named bp_*; blanks reach the act as absent so its zod says what is missing
const profileOf = (d: FormData) => ({ type: str(d, "bp_type"), revenue: str(d, "bp_revenue"), website: str(d, "bp_website"), goal: str(d, "bp_goal"), team: str(d, "bp_team"), roles: str(d, "bp_roles"), audience: str(d, "bp_audience"), tools: d.getAll("bp_tools").map(String).filter(Boolean), toolsOther: str(d, "bp_toolsOther") });
// a step left blank is no profile: an old project's (before 0084) brief still saves (review 2026-11-17)
const filled = (p: ReturnType<typeof profileOf>) => Object.values(p).some((v) => (Array.isArray(v) ? v.length : v?.trim()));
const briefOf = (d: FormData) => ({ existingBusiness: d.get("existingBusiness") === "on", context: str(d, "context"), profile: d.get("existingBusiness") === "on" && filled(profileOf(d)) ? profileOf(d) : undefined, references: (str(d, "references") ?? "").split("\n").map((l) => l.trim()).filter(Boolean), collaboratorIds: d.getAll("collaboratorIds").map(String).filter(Boolean) });

export async function createProjectAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const made = await create({ title: str(d, "title"), objective: str(d, "objective"), jobIds: d.getAll("jobIds").map(String).filter(Boolean), ...briefOf(d) });
  // a document given with the new project goes on it through the project's own act (client call 2026-11-07, 16:18)
  const f = d.get("file");
  if (!made.ok || !made.shows || !f || typeof f === "string" || !f.size) return made;
  const added = await addDocument({ projectId: (made.shows as { id: string }).id, name: f.name, file: Buffer.from(await f.arrayBuffer()) }, { opId: opFor(d, "document") ?? null });
  return { ...made, says: added.ok ? `${made.says} ${added.says}` : `${made.says} The document was not added: ${added.says}` };
}
/** "Open project" on an unposted plan: the project is made from it (or found) and the page follows. */
export async function openPlanProjectAction(planId: string): Promise<Outcome> { return fromPlan({ planId }); }
/** "Open project" on a plan: the project is made and opened, nothing is posted (user 2026-11-26: a plan of Pantara AI's work alone opens too). */
export async function openPlanFormAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return fromPlan({ planId: str(d, "planId") }); }
export async function updateBriefAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return updateBrief({ projectId: str(d, "projectId"), ...briefOf(d) }); }
/** A brick changed from the project page's market preview: the plan's own editRows at the `at` the page was drawn with (client call 2026-11-07). */
export async function editPlanBrickAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const price = str(d, "price")?.trim(); const scope = str(d, "scope")?.trim();
  return editRows({ planId: str(d, "planId"), at: str(d, "at"), set: [{ seq: Number(str(d, "seq")), title: str(d, "title"), ...(price ? { price } : {}), ...(scope !== undefined ? { scope: scope || null } : {}) }], add: [], drop: [] });
}
export async function addJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addJob({ projectId: str(d, "projectId"), jobId: str(d, "jobId") }); }
export async function removeJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeJob({ projectId: str(d, "projectId"), jobId: str(d, "jobId") }); }
export async function reorderAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reorder({ projectId: str(d, "projectId"), jobIds: (str(d, "order") ?? "").split(",").map((s) => s.trim()).filter(Boolean) }); }
export async function setDependencyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setDependency({ projectId: str(d, "projectId"), jobId: str(d, "jobId"), dependsOnJobId: str(d, "dependsOnJobId") }); }
export async function removeDependencyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeDependency({ projectId: str(d, "projectId"), jobId: str(d, "jobId"), dependsOnJobId: str(d, "dependsOnJobId") }); }
export async function inviteCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); { const companyId = await companyIdOf(str(d, "companyId")); return companyId ? inviteCompany({ projectId: str(d, "projectId"), companyId, part: str(d, "part") }) : NO_COMPANY; } }
export async function respondProjectAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return respondToInvite({ projectId: str(d, "projectId"), decision: str(d, "decision") }); }

const NO_COMPANY: Outcome = { ok: false, refused: true, says: "No company answers to that handle. It is on their record page, after the @.", code: "no-company" };
async function companyIdOf(v: string | undefined): Promise<string | null> { const { companyIdFromHandleOrId } = await import("@/modules/companies/queries"); return companyIdFromHandleOrId(v); }

export async function addProjectDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const f = d.get("file");
  const file = f && typeof f !== "string" && "arrayBuffer" in f ? Buffer.from(await f.arrayBuffer()) : undefined;
  return addDocument({ projectId: str(d, "projectId"), name: f && typeof f !== "string" && "name" in f ? String(f.name) : "", file });
}
export async function removeProjectDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeDocument({ documentId: str(d, "documentId") }); }
/** Delete a project (client call 2026-11-13); the form's own confirm step has run before this. */
export async function deleteProjectAction(projectId: string): Promise<Outcome> { return deleteProject({ projectId }); }

/** A brick the company sells, attached to or taken off its own project's overview (client call 2026-11-26, 40:14). */
export async function addSoldAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addSold({ projectId: String(d.get("projectId") ?? ""), jobId: String(d.get("jobId") ?? "") }); }
export async function removeSoldAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeSold({ projectId: String(d.get("projectId") ?? ""), jobId: String(d.get("jobId") ?? "") }); }

/** The venture brief's form (design/39): every section, decisions one per line, and what hired workers see as checkboxes named shared. */
export async function editVentureBriefAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return editVentureBrief({ projectId: str(d, "projectId"), what: str(d, "what"), audience: str(d, "audience"), positioning: str(d, "positioning"), brandName: str(d, "brandName"), voice: str(d, "voice"),
    decisions: (str(d, "decisions") ?? "").split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean), shared: d.getAll("shared").map(String).filter(isShareable) });
}
/** The project's instructions for Pantara AI (0134): an empty box clears them. */
export async function setProjectInstructionsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setProjectInstructions({ projectId: str(d, "projectId"), instructions: str(d, "instructions") ?? "" }); }
export async function fillVentureBriefAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return fillVentureBrief({ projectId: str(d, "projectId") }); }
export async function decideVentureBriefAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideVentureBrief({ proposalId: str(d, "proposalId"), accept: str(d, "accept") === "yes" }); }

/** Budget pots (Checklist 45): amounts are typed in whole units and pence, as a price is ("300", "1,250.50"). */
const minorOf = (d: FormData, k: string) => { const t = (str(d, k) ?? "").trim(); return t === "" ? "0" : (toMinor(t)?.toString() ?? "x"); };
export async function setPotAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const plan = str(d, "planId");
  return setPot({ projectId: str(d, "projectId"), potId: str(d, "potId") || null, planId: plan && plan !== "rest" ? plan : null, name: str(d, "name"), sizeMinor: minorOf(d, "size"), currency: str(d, "currency"), period: str(d, "period"), carryOver: d.get("carryOver") === "on", askAboveMinor: minorOf(d, "askAbove") });
}
export async function keepPotAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return keepPot({ potId: str(d, "potId") }); }
export async function dismissSwitchIdeaAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return dismissSwitchIdea({ projectId: str(d, "projectId"), kind: str(d, "kind") as "site_watch" }); }
export async function removePotAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removePot({ potId: str(d, "potId") }); }
export async function undoPotChangeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return undoPotChange({ projectId: str(d, "projectId"), eventId: str(d, "eventId") }); }
// Rules (Checklist 7-10): a blank price or deadline is none; a price that is not money is refused by the act's own words
const priceOf = (d: FormData, k: string) => { const t = (str(d, k) ?? "").trim(); return t === "" ? null : (toMinor(t)?.toString() ?? "x"); };
export async function setRuleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const days = (str(d, "days") ?? "").trim();
  return setRule({ projectId: str(d, "projectId"), ruleId: str(d, "ruleId") || null, watch: str(d, "watch"), host: str(d, "host"), line: str(d, "line"), action: str(d, "action"),
    work: { title: str(d, "title") || null, brief: str(d, "brief") || null, fieldId: str(d, "fieldId") || null, criteria: (str(d, "criteria") ?? "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean), priceMinor: priceOf(d, "price"), currency: str(d, "currency") || "GBP", days: days === "" ? null : days }, confirmed: d.get("confirmed") === "on" });
}
export async function switchRuleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return switchRule({ ruleId: str(d, "ruleId"), on: str(d, "on") === "on", confirmed: d.get("confirmed") === "on" }); }
export async function removeRuleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeRule({ ruleId: str(d, "ruleId") }); }
export async function putOffRuleWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return putOffRuleWork({ ruleId: str(d, "ruleId") }); }
export async function undoRuleChangeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return undoRuleChange({ projectId: str(d, "projectId"), eventId: str(d, "eventId") }); }
export async function postRuleWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return postRuleWork({ ruleId: str(d, "ruleId"), confirmed: d.get("confirmed") === "on" }); }
// Money & profit (Checklist 42, 66): a blank figure is not given; one that is not a figure reaches the act as such, so its zod refuses it
const countOf = (d: FormData, k: string) => { const t = (str(d, k) ?? "").replace(/[,\s]/g, ""); return t === "" ? null : /^\d{1,10}(\.\d{1,3})?$/.test(t) ? Number(t) : -1; };
export async function setEstimatesAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const fee = (str(d, "feePct") ?? "").trim();
  return setEstimates({ projectId: str(d, "projectId"), currency: str(d, "currency"), item: str(d, "item") || null, priceMinor: priceOf(d, "price"), unitCostMinor: priceOf(d, "unitCost"), fixedMonthlyMinor: priceOf(d, "fixedMonthly"),
    cashMinor: priceOf(d, "cash"), salesPerMonth: countOf(d, "salesPerMonth"), feeBp: fee === "" ? null : percentToBp(fee) ?? -1 });
}
export async function setPlanResultAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setPlanResult({ projectId: str(d, "projectId"), planId: str(d, "planId"), count: countOf(d, "count") ?? -1, unit: str(d, "unit") }); }
export async function setManagerLimitAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setManagerLimit({ minor: minorOf(d, "minor"), currency: str(d, "currency") }); }
