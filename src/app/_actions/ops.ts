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
