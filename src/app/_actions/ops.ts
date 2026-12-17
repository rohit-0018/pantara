"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { markFaultSeen, clearFault } from "@/modules/admin/acts/faults";
import { setMemberState } from "@/modules/admin/acts/members";
import { setPersonState } from "@/modules/admin/acts/people";
import { makeInviteLink, revokeInviteLink } from "@/modules/admin/acts/invites";
import { reply, close } from "@/modules/support/acts/tickets";
import { takeReport, decideReport } from "@/modules/admin/acts/reports";
import { setPlatformText, setStudioTools } from "@/modules/admin/acts/settings";
import { updatePlan } from "@/modules/premium/acts/plans";
import { templateFromPlan, editTemplate } from "@/modules/studio/acts/platform-templates";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function faultSeenAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return markFaultSeen({ code: str(d, "code") }); }
export async function faultClearAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return clearFault({ code: str(d, "code") }); }
export async function memberStateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setMemberState({ companyId: str(d, "companyId"), state: str(d, "state"), reason: str(d, "reason") }); }
export async function personStateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setPersonState({ personId: str(d, "personId"), state: str(d, "state"), reason: str(d, "reason") }); }
export async function makeInviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return makeInviteLink({ cap: str(d, "cap"), note: str(d, "note") }); }
export async function revokeInviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return revokeInviteLink({ linkId: str(d, "linkId") }); }
export async function ticketReplyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reply({ ticketId: str(d, "ticketId"), body: str(d, "body"), close: d.get("close") === "on" }); }
export async function ticketCloseAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return close({ ticketId: str(d, "ticketId") }); }
export async function takeReportAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return takeReport({ reportId: str(d, "reportId") }); }
export async function decideReportAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideReport({ reportId: str(d, "reportId"), decision: str(d, "decision"), reason: str(d, "reason") }); }
export async function updatePlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const num = (k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
  return updatePlan({ code: str(d, "code"), name: num("name"), monthlyMinor: num("monthlyMinor"), creditsMonthly: num("creditsMonthly"), sixMonthsMinor: num("sixMonthsMinor"), creditsOnce: num("creditsOnce"), openJobs: num("openJobs"), projects: num("projects"), rooms: num("rooms"), feeBps: num("feeBps"), seoScan: d.get("seoScan") === "on" });
}
export async function setStudioToolsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setStudioTools({ code: d.get("code") === "on", fetch: d.get("fetch") === "on", thinking: d.get("thinking") === "on" }); }
export async function setPlatformTextAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setPlatformText({ key: str(d, "key"), value: str(d, "value") ?? "" }); }
/** The plan is pasted as its Studio link or its id (Checklist 32). */
export async function templateFromPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const plan = (str(d, "plan") ?? "").match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0] ?? str(d, "plan");
  return templateFromPlan({ planId: plan, title: str(d, "title") });
}
/** Each job of the template is its own row of fields: row.<seq>.title, .phase, .price, .scope, .remove (Checklist 32). */
export async function editTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const seqs = [...new Set([...d.keys()].map((k) => k.match(/^row\.(\d+)\.title$/)?.[1]).filter((x): x is string => !!x))];
  const rows = seqs.map((seq) => ({ seq, title: str(d, `row.${seq}.title`) ?? "", phase: str(d, `row.${seq}.phase`), price: str(d, `row.${seq}.price`), scope: str(d, `row.${seq}.scope`), remove: d.get(`row.${seq}.remove`) === "on" }));
  const add = str(d, "add.title") ? { title: str(d, "add.title"), field: str(d, "add.field"), typeCode: str(d, "add.typeCode") || undefined, phase: str(d, "add.phase"), price: str(d, "add.price") } : undefined;
  return editTemplate({ label: str(d, "label"), title: str(d, "title"), matches: str(d, "matches"), rows, add, questions: str(d, "questions") });
}
