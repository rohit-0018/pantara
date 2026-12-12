// The venture brief's reads (design/39): the whole brief and its waiting proposals for the project's own company; the shared sections for
// a company holding one of the project's jobs, only while it holds it; and the text Pantara AI reads. Visibility is in each WHERE.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { SHARED_BY_DEFAULT, SHAREABLE, decisionsOf, briefText, type VentureBrief, type Shareable, type Section } from "./venture";

/** A job's holder reads the brief from accepting it until it is paid; once handed back, withdrawn or expired, no longer. */
export const HELD = ["accepted", "delivered", "disputed", "confirmed", "paid"] as const;

const linksOf = (v: unknown) => (Array.isArray(v) ? v.filter((l): l is string => typeof l === "string" && /^https?:\/\//i.test(l)) : []);
const sharedOf = (v: string[] | null | undefined): Shareable[] => (v ?? SHARED_BY_DEFAULT).filter((s): s is Shareable => (SHAREABLE as readonly string[]).includes(s));

type Row = { what: string | null; audience: string | null; positioning: string | null; brand_name: string | null; voice: string | null; decisions: unknown; shared: string[] | null; updated_at: Date | null; reference_links: unknown; instructions: string | null };
const shape = (r: Row): VentureBrief => ({
  what: r.what, audience: r.audience, positioning: r.positioning, brandName: r.brand_name, voice: r.voice,
  decisions: decisionsOf(r.decisions), links: linksOf(r.reference_links), shared: sharedOf(r.shared), updatedAt: r.updated_at, instructions: r.instructions,
});

const briefColumns = ["b.what", "b.audience", "b.positioning", "b.brand_name", "b.voice", "b.decisions", "b.shared", "b.updated_at", "p.reference_links", "b.instructions"] as const;

export type BriefProposal = { id: string; section: Section | "decision"; body: string; why: string | null; source: "studio" | "ai_work"; createdAt: Date };

/** The whole brief and what waits for the owner's yes: the project's own company only, else null. */
export async function ventureBriefOf(projectId: string, actor: Actor | null): Promise<{ brief: VentureBrief; proposals: BriefProposal[] } | null> {
  if (!actor?.companyId) return null;
  const r = await db().selectFrom("projects as p").leftJoin("venture_briefs as b", "b.project_id", "p.id").select(briefColumns)
    .where("p.id", "=", projectId).where("p.company_id", "=", actor.companyId).executeTakeFirst();
  if (!r) return null;
  const proposals = await db().selectFrom("venture_brief_proposals").select(["id", "section", "body", "why", "source", "created_at"])
    .where("project_id", "=", projectId).where("company_id", "=", actor.companyId).where("state", "=", "proposed").orderBy("created_at").limit(20).execute();
  return { brief: shape(r), proposals: proposals.map((x) => ({ id: x.id, section: x.section as BriefProposal["section"], body: x.body, why: x.why, source: x.source as BriefProposal["source"], createdAt: x.created_at })) };
}

export type SharedBrief = { project: string; sections: { key: Shareable; text: string | string[] }[] };

const sharedSections = (b: VentureBrief): SharedBrief["sections"] => {
  const value: Record<Shareable, string | string[] | null> = { what: b.what, audience: b.audience, positioning: b.positioning, brand_name: b.brandName, voice: b.voice, decisions: b.decisions.map((d) => d.text), links: b.links };
  return b.shared.flatMap((key) => { const v = value[key]; return v && v.length ? [{ key, text: v }] : []; });
};

/** What a company the owner invited into the project is shown of its brief, from the invitation on and for as long as it is in the project
 *  (client call 2026-12-07): the same shared sections a job's holder reads, read live, so an edit shows at once. One that left sees none. */
export async function briefForMember(projectId: string, actor: Actor | null): Promise<SharedBrief | null> {
  if (!actor?.companyId) return null;
  const r = await db().selectFrom("projects as p").innerJoin("venture_briefs as b", "b.project_id", "p.id").innerJoin("project_members as m", "m.project_id", "p.id").select([...briefColumns, "p.title"])
    .where("p.id", "=", projectId).where("m.company_id", "=", actor.companyId).where("m.state", "in", ["invited", "joined"]).executeTakeFirst();
  const sections = r ? sharedSections(shape(r)) : [];
  return r && sections.length ? { project: r.title, sections } : null;
}

/** What a company holding this job is shown of its project's brief: only the sections the owner shares, only while it holds the job. */
export async function briefForHolder(jobId: string, actor: Actor | null): Promise<SharedBrief | null> {
  if (!actor?.companyId) return null;
  const r = await db().selectFrom("jobs as j").innerJoin("project_jobs as pj", "pj.job_id", "j.id").innerJoin("projects as p", "p.id", "pj.project_id")
    .innerJoin("venture_briefs as b", "b.project_id", "p.id").select([...briefColumns, "p.title"])
    .where("j.id", "=", jobId).where("j.holder_company_id", "=", actor.companyId).where("j.state", "in", [...HELD]).whereRef("p.company_id", "=", "j.company_id")
    .executeTakeFirst();
  if (!r) return null;
  const sections = sharedSections(shape(r));
  return sections.length ? { project: r.title, sections } : null;
}

/** The brief as Pantara AI reads it in the project's conversation and its pieces: the project's own company's, the whole of it. */
export async function ventureBriefForModel(projectId: string | null, companyId: string): Promise<string> {
  if (!projectId) return "";
  const r = await db().selectFrom("projects as p").innerJoin("venture_briefs as b", "b.project_id", "p.id").select(briefColumns)
    .where("p.id", "=", projectId).where("p.company_id", "=", companyId).executeTakeFirst();
  return r ? briefText(shape(r)) : "";
}

/** The project's standing instructions as Pantara AI follows them (0134): the project's own company's, and only on its own project. */
export async function projectInstructionsFor(projectId: string | null, companyId: string): Promise<string> {
  if (!projectId) return "";
  const r = await db().selectFrom("projects as p").innerJoin("venture_briefs as b", "b.project_id", "p.id").select("b.instructions")
    .where("p.id", "=", projectId).where("p.company_id", "=", companyId).executeTakeFirst();
  return r?.instructions?.trim() ?? "";
}
