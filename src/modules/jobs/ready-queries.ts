// The job page's "Ready to work" panel (Checklist 52-53, design/53): the brief, Pantara AI's draft, the access, the "done" checklist and the
// measures, the price and its money, the deadline, and the terms the owner confirmed. The owner reads it from posting on, with what is
// missing; the worker reads it from the moment they are approved until the job is paid. Visibility is in the WHERE.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { judge, readyFactsOfJob, accessGiven, type ReadyFacts, type Readiness } from "@/core/readiness";
import { termsOfJob, type TermsRow } from "@/core/job-terms";

/** A worker reads the panel from being approved until the job is paid; once it is handed back, withdrawn or expired, no longer. */
export const WORKER_STATES = ["accepted", "delivered", "disputed", "confirmed", "paid"] as const;
const OWNER_STATES = ["open", "accepted", "delivered", "disputed", "confirmed", "paid"] as const;

export type ReadyPanel = {
  jobId: string; side: "owner" | "worker"; readiness: Readiness; facts: ReadyFacts; terms: TermsRow | null;
  criteria: string[]; measures: string[]; projectCode: string | null;
  access: { what: string; connector: "google" | "x" | null; given: boolean; live: boolean }[];
  /** a draft the viewer may download from the job's own address */ draftHref: string | null;
};

export async function readyPanelOf(jobId: string, viewer: Pick<Actor, "companyId"> | null): Promise<ReadyPanel | null> {
  if (!viewer?.companyId) return null;
  const me = viewer.companyId;
  const j = await db().selectFrom("jobs as j").leftJoin("projects as p", "p.id", "j.project_id")
    .select(["j.id", "j.code", "j.company_id", "j.holder_company_id", "j.state", "j.criteria", "j.measures", "p.code as project_code"])
    .where("j.id", "=", jobId)
    .where((eb) => eb.or([eb.and([eb("j.company_id", "=", me), eb("j.state", "in", [...OWNER_STATES])]), eb.and([eb("j.holder_company_id", "=", me), eb("j.state", "in", [...WORKER_STATES])])]))
    .executeTakeFirst();
  if (!j) return null;
  const [facts, terms, inProject] = await Promise.all([readyFactsOfJob(db(), j.id), termsOfJob(db(), j.id),
    j.project_code ? null : db().selectFrom("project_jobs as pj").innerJoin("projects as p", "p.id", "pj.project_id").select("p.code").where("pj.job_id", "=", j.id).where("p.company_id", "=", j.company_id).executeTakeFirst()]);
  if (!facts) return null;
  const side = j.company_id === me ? "owner" : "worker";
  return {
    jobId: j.id, side, facts, terms, readiness: judge(facts, "start", { outside: "allowed" }),
    criteria: Array.isArray(j.criteria) ? (j.criteria as { text: string }[]).map((c) => c.text) : [],
    measures: Array.isArray(j.measures) ? (j.measures as string[]) : [],
    projectCode: j.project_code ?? inProject?.code ?? null,
    access: facts.access.lines.map((l) => ({ ...l, live: accessGiven({ ...l, given: false }, facts.access.live) })),
    draftHref: facts.draft.state === "done" && facts.draft.workId ? `/jobs/${j.code}/draft` : null,
  };
}

/** The draft's piece, for the job's own download address: the owner, or the worker while they hold the job; null otherwise. */
export async function draftForViewer(code: string, viewer: Pick<Actor, "companyId"> | null): Promise<{ workId: string; companyId: string; planId: string } | null> {
  if (!viewer?.companyId) return null;
  const j = await db().selectFrom("jobs").select(["id", "company_id", "holder_company_id", "state"]).where("code", "=", code.toUpperCase()).executeTakeFirst();
  if (!j) return null;
  const mine = j.company_id === viewer.companyId || (j.holder_company_id === viewer.companyId && (WORKER_STATES as readonly string[]).includes(j.state));
  if (!mine) return null;
  const f = await readyFactsOfJob(db(), j.id);
  return f?.draft.workId && f.draft.planId ? { workId: f.draft.workId, companyId: j.company_id, planId: f.draft.planId } : null;
}
