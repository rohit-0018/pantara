// The before values on a job-edit card are read from the row here, never from the model.
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import type { Actor } from "@/core/session";
import type { JobCard, ProposalChange } from "@/core/agent/turns";
import { ongoingCards } from "@/modules/assistant/job-cards";

export const HELD_SAYS = "Someone is working on this job, so it can't be changed. Nothing was written.";
const NOT_YOURS = "That job is not one this company posted, so it is not changed here.";

const crit = (v: unknown) => (Array.isArray(v) ? v : []).map((c) => typeof c === "string" ? c : (c as { text?: string })?.text ?? "").filter(Boolean).join("; ") || "none";
const day = (v: unknown) => { const d = v ? new Date(String(v)) : null; return d && !isNaN(+d) ? d.toISOString().slice(0, 16).replace("T", " ") : "none"; };
const terms = (v: unknown) => { const t = (v ?? {}) as { kinds?: string[]; hold?: string }; return [t.kinds?.join(", "), t.hold && `hold ${t.hold}`].filter(Boolean).join("; ") || "default"; };

/** Why the job cannot be edited now, in words for the member; null when it can. */
export async function editBlock(jobId: unknown, actor: Actor): Promise<string | null> {
  if (typeof jobId !== "string" || !/^[0-9a-f-]{36}$/i.test(jobId)) return NOT_YOURS;
  const j = await db().selectFrom("jobs").select(["state", "holder_company_id"]).where("id", "=", jobId).where("company_id", "=", actor.companyId!).executeTakeFirst();
  if (!j) return NOT_YOURS;
  if (j.holder_company_id) return HELD_SAYS;
  return j.state === "open" ? null : `A ${j.state} job can't be changed. Nothing was written.`;
}

export async function jobEditCard(i: Record<string, unknown>, actor: Actor): Promise<{ title: string; lines: string[]; changes: ProposalChange[]; job?: JobCard }> {
  const j = await db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id").selectAll("j").select("f.name as field_name").where("j.id", "=", String(i.jobId)).where("j.company_id", "=", actor.companyId!).executeTakeFirst();
  if (!j) return { title: "Change the job", lines: [NOT_YOURS], changes: [] };
  const cur = String(i.currency ?? j.currency);
  const money = (minor: unknown, c: string) => { try { return fmt(BigInt(String(minor)), c); } catch { return "no price"; } };
  const fieldName = async (id: string) => (await db().selectFrom("fields").select("name").where("id", "=", id).executeTakeFirst())?.name ?? id;
  const rows: [string, string, string | null][] = [
    ["Title", j.title, typeof i.title === "string" ? i.title.trim() : null],
    ["Description", j.description || "none", typeof i.description === "string" ? i.description.trim() || "none" : null],
    ["Field", j.field_name, typeof i.fieldId === "string" && i.fieldId !== j.field_id ? await fieldName(i.fieldId) : null],
    ["Kind of work", j.job_type_code ?? "none", "jobTypeCode" in i ? String(i.jobTypeCode || "none") : null],
    ["Price", money(j.price, j.currency), i.price !== undefined || i.currency !== undefined ? money(i.price ?? j.price, cur) : null],
    ["Deadline", day(j.deadline), "deadline" in i ? day(i.deadline) : null],
    ["Done when", crit(j.criteria), "criteria" in i ? crit(i.criteria) : null],
    ["Payment terms", terms(j.payment_terms), "paymentTerms" in i ? terms(i.paymentTerms) : null],
    ["Seen by", j.visibility, typeof i.visibility === "string" ? i.visibility : null],
    ["Room", j.society_id ?? "none", "societyId" in i ? String(i.societyId ?? "none") : null],
  ];
  const changes = rows.filter(([, b, a]) => a !== null && a !== b).map(([label, before, after]) => ({ label, before, after: after! }));
  const job = (await ongoingCards(actor.companyId!, { ids: [j.id] }))[0];
  return { title: `Change ${j.code} "${j.title.slice(0, 60)}"`, lines: changes.length ? [] : ["Nothing differs from what the job says now."], changes, ...(job && { job }) };
}
