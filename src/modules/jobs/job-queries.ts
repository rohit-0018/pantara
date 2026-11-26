// Reads the job page draws beyond the job itself (the prototype's brick, ported): who is on it with their standing, where it
// sits in a project, what jobs of its kind settled for, how many saved it. Visibility is the same SQL rule as the market.
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import { faceSql } from "@/core/faces";
import { visibleTo, namesPeopleOn, type Viewer } from "./queries";

const DONE = ["confirmed", "paid"];

/** The two companies on a job: the score as their record shows it to this viewer, how many jobs each has seen both sides tick, its logo,
 *  and the person who posted it or took it (from the job's events) — that name to the job's two parties and operators only, as its
 *  history names people (namesPeopleOn, 24 E-7); anyone else reads the companies alone. */
export async function partiesOf(ids: { jobId: string; posterId: string; holderId: string | null }, viewer: Viewer) {
  const list = [ids.posterId, ...(ids.holderId ? [ids.holderId] : [])];
  const named = namesPeopleOn(viewer, { company_id: ids.posterId, holder_company_id: ids.holderId });
  const [companies, done, acts] = await Promise.all([
    db().selectFrom("companies as c").select(["c.id", "c.score", "c.logo_file_id", faceSql("c.id").as("face")]).where("c.id", "in", list).execute(),
    db().selectFrom("jobs").select(["company_id", "holder_company_id"]).where("state", "in", DONE).where("decided_by_operator", "=", false) // both ticked: not an operator's decision (0024)
      .where((eb) => eb.or([eb("company_id", "in", list), eb("holder_company_id", "in", list)])).execute(),
    named ? db().selectFrom("events").innerJoin("persons as p", "p.id", "events.actor_person_id").select(["events.name", "events.actor_company_id", "p.name as person"])
      .where("events.subject_type", "=", "job").where("events.subject_id", "=", ids.jobId).where("events.actor_company_id", "in", list).orderBy("events.at", "desc").execute() : Promise.resolve([]),
  ]);
  // who posted it, and who took it for the holder (a hand-on's new holder has no accept of its own: their latest act stands in)
  const personOf = (id: string, act: string) => (acts.find((e) => e.actor_company_id === id && e.name === act) ?? acts.find((e) => e.actor_company_id === id))?.person ?? null;
  const seen = new Map((await redactForViewer(db(), viewer, companies.map((c) => ({ id: c.id, score: c.score })))).map((c) => [c.id, c.score ?? null]));
  const confirmed = (id: string) => done.filter((j) => j.company_id === id || j.holder_company_id === id).length;
  const one = (id: string, act: string) => { const c = companies.find((x) => x.id === id); return { score: seen.get(id) ?? null, confirmed: confirmed(id), face: c?.face ?? null, logo: c?.logo_file_id ?? null, person: personOf(id, act) }; };
  return { poster: one(ids.posterId, "job.posted"), holder: ids.holderId ? one(ids.holderId, "job.accepted") : null };
}

/** How many companies saved this job: a number, never a list. */
export async function savedCount(jobId: string): Promise<number> {
  const r = await db().selectFrom("saved_jobs").select((eb) => eb.fn.count<number>("company_id").distinct().as("n")).where("job_id", "=", jobId).executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** Settled jobs by code, for the "what this type settles for" list; only those this viewer may see. */
export async function settledByCodes(codes: string[], viewer: Viewer) {
  if (codes.length === 0) return [];
  const rows = await db().selectFrom("jobs").select(["jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.state", "jobs.confirmed_at"])
    .where("jobs.code", "in", codes).where("jobs.state", "in", DONE).where("jobs.decided_by_operator", "=", false /* the prices sample's rule (0024) */).where(visibleTo(viewer)).execute();
  const order = new Map(codes.map((c, i) => [c, i]));
  return rows.map((r) => ({ ...r, price: BigInt(r.price) })).sort((a, b) => (order.get(a.code) ?? 0) - (order.get(b.code) ?? 0));
}


/** The project a job belongs to, what must close before it and what waits on it. null when it belongs to none, or when this
 *  viewer may not read the project (the same rule as the project page: its owner, a joined member, a holder of one of its jobs, an operator). */
export async function whereItSits(jobId: string, viewer: Viewer) {
  const link = await db().selectFrom("project_jobs as pj").innerJoin("projects as p", "p.id", "pj.project_id")
    .select(["p.id", "p.code", "p.title", "p.company_id"]).where("pj.job_id", "=", jobId).executeTakeFirst();
  if (!link) return { project: null, before: [], after: [], unseen: 0, beforeOpen: 0 };
  const jobs = await db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id")
    .select(["j.id", "j.code", "j.state", "j.holder_company_id", "pj.position"]).where("pj.project_id", "=", link.id).orderBy("pj.position").execute();
  let may = !!viewer?.operator || (!!viewer?.companyId && (viewer.companyId === link.company_id || jobs.some((j) => j.holder_company_id === viewer.companyId)));
  if (!may && viewer?.companyId) {
    may = !!(await db().selectFrom("project_members").select("company_id").where("project_id", "=", link.id).where("company_id", "=", viewer.companyId).where("state", "=", "joined").executeTakeFirst());
  }
  if (!may) return null;
  const deps = await db().selectFrom("project_dependencies").select(["job_id", "depends_on_job_id"]).where("project_id", "=", link.id)
    .where((eb) => eb.or([eb("job_id", "=", jobId), eb("depends_on_job_id", "=", jobId)])).execute();
  const beforeIds = deps.filter((d) => d.job_id === jobId).map((d) => d.depends_on_job_id);
  const afterIds = deps.filter((d) => d.depends_on_job_id === jobId).map((d) => d.job_id);
  const ids = [...beforeIds, ...afterIds];
  const rows = ids.length === 0 ? [] : await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").leftJoin("companies as h", "h.id", "jobs.holder_company_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.field_id", "f.hue_solid", "f.hue_room", "f.hue_deep", "h.name as holder_name", "h.handle as holder_handle"])
    .where("jobs.id", "in", ids).where(visibleTo(viewer)).execute();
  const row = (id: string) => rows.find((r) => r.id === id);
  const shape = (r: NonNullable<ReturnType<typeof row>>) => ({ ...r, price: BigInt(r.price) });
  const done = jobs.filter((j) => DONE.includes(j.state)).length;
  return {
    project: { code: link.code, title: link.title, total: jobs.length, done, at: jobs.findIndex((j) => j.id === jobId) + 1, jobs: jobs.map((j) => ({ code: j.code, state: j.state, here: j.id === jobId })) },
    before: beforeIds.map(row).filter((r): r is NonNullable<typeof r> => !!r).map(shape),
    after: afterIds.map(row).filter((r): r is NonNullable<typeof r> => !!r).map(shape),
    /** dependencies this viewer may not read, counted so the sentence stays true */
    unseen: ids.length - rows.length,
    beforeOpen: beforeIds.map(row).filter((r) => r && !DONE.includes(r.state)).length,
  };
}

/** The day count between now and a deadline, whole days, negative when past (a figure, so it lives beside the queries that feed it). */
/** Whole days, counted the way every card counts them (full days left, full days over), so one job never shows 18 and 19. */
export function daysTo(deadline: Date, now = new Date()): number {
  const ms = deadline.getTime() - now.getTime();
  return ms >= 0 ? Math.floor(ms / 86_400_000) : -Math.floor(-ms / 86_400_000);
}

/** The companies with an offer on a job, as the poster weighs them: the score their record shows this viewer, and how many jobs in this
 *  job's field each has held to two ticks (pantara1 brick: "5 confirmed in this field · standing 85"). */
export async function offerersOf(ids: string[], fieldId: string, viewer: Viewer) {
  if (ids.length === 0) return new Map<string, { score: number | null; inField: number }>();
  const [companies, done] = await Promise.all([
    db().selectFrom("companies").select(["id", "score"]).where("id", "in", ids).execute(),
    db().selectFrom("jobs").select("holder_company_id").where("state", "in", DONE).where("decided_by_operator", "=", false).where("field_id", "=", fieldId).where("holder_company_id", "in", ids).execute(),
  ]);
  const seen = new Map((await redactForViewer(db(), viewer, companies.map((c) => ({ id: c.id, score: c.score })))).map((c) => [c.id, c.score ?? null]));
  return new Map(ids.map((id) => [id, { score: seen.get(id) ?? null, inField: done.filter((j) => j.holder_company_id === id).length }]));
}
