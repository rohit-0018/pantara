// The project's People panel (Checklist 96-97, design/58): who is on the project in what role, the bricks given to people, what members
// suggested, the comments, and for a member or a viewer the plans as their role reads them. Prices are dropped here, in the read: a member
// sees a price only on a brick given to them, a viewer or an invited company only where the owner shares the money.
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import type { Actor } from "@/core/session";
import { peopleOn, handsOf, ROLE_LABEL, ROLE_DOES, type RoleRead, type PersonOnProject, type Section } from "./role-queries";

export type PanelBrick = { key: string; handId: string | null; planId: string | null; seq: number | null; jobId: string | null; title: string; price: string | null; to: string | null; mine: boolean;
  /** a brick of your own not posted yet: its draft and checklist, which you may edit */ draft?: { scope: string | null; criteria: string[] } | null };
export type PanelPlan = { id: string; title: string; bricks: { seq: number; title: string; price: string | null; mine: boolean; posted: boolean }[] };
export type PeoplePanel = {
  me: { role: NonNullable<RoleRead["role"]>; label: string; does: string; closed: boolean; sections: Section[]; owner: boolean; runs: boolean; /** the project's owner, whose business memory a member reads */ ownerId: string | null; companyId: string };
  people: PersonOnProject[]; companies: { id: string; name: string; state: string; sections: Section[]; bricks: number }[];
  /** bricks given to someone: every one for those who run the project, the reader's own (and their company's) for the rest */ handed: PanelBrick[];
  /** bricks not given to anyone yet, for handing out (those who run it only) */ free: PanelBrick[];
  /** the plans as a member or a viewer with plans shared reads them; null for those who run the project (the page shows them whole) */ plans: PanelPlan[] | null;
  suggestions: { id: string; title: string; why: string | null; by: string }[];
  comments: { id: string; body: string; by: string; at: Date }[];
};

type Row = { seq: number; title: string; price?: string | null; currency?: string; postedJobId?: string | null; by?: string; scope?: string | null; criteria?: string[] };

export async function peoplePanelOf(projectId: string, actor: Pick<Actor, "personId" | "companyId" | "role">): Promise<PeoplePanel | null> {
  const on = await peopleOn(projectId, actor);
  if (!on) return null;
  const { me } = on;
  const role = me.role!;
  const runs = role === "owner" || role === "manager";
  const seesPlans = runs || role === "member" || me.sections.includes("plans");
  const seesMoney = runs || me.sections.includes("money");
  const [plans, hands, mine, suggestions, comments, jobs] = await Promise.all([
    db().selectFrom("studio_plans").select(["id", "title", "objective", "rows"]).where("project_id", "=", projectId).where("company_id", "=", me.companyId).orderBy("created_at").execute(),
    db().selectFrom("project_brick_hands as h").leftJoin("persons as p", "p.id", "h.person_id").leftJoin("companies as c", "c.id", "h.company_id")
      .select(["h.id", "h.plan_id", "h.seq", "h.job_id", "h.person_id", "h.company_id", "p.name as person_name", "p.email", "c.name as company_name"]).where("h.project_id", "=", projectId).orderBy("h.created_at").execute(),
    handsOf(projectId, actor),
    runs ? db().selectFrom("project_job_suggestions as s").innerJoin("persons as p", "p.id", "s.by_person_id").select(["s.id", "s.title", "s.why", "p.name", "p.email"]).where("s.project_id", "=", projectId).where("s.state", "=", "waiting").orderBy("s.created_at").execute() : [],
    db().selectFrom("project_comments as c").innerJoin("persons as p", "p.id", "c.by_person_id").select(["c.id", "c.body", "c.created_at", "p.name", "p.email"]).where("c.project_id", "=", projectId).orderBy("c.created_at", "desc").limit(30).execute(),
    db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select(["j.id", "j.title", "j.price", "j.currency"]).where("pj.project_id", "=", projectId).execute(),
  ]);
  const rowsOf = (p: { rows: unknown }) => (Array.isArray(p.rows) ? p.rows : []) as Row[];
  const rowBy = new Map(plans.flatMap((p) => rowsOf(p).map((r) => [`${p.id}:${r.seq}`, r] as const)));
  const jobBy = new Map(jobs.map((j) => [j.id, j]));
  const priceOf = (price: string | null | undefined, currency: string | undefined, own: boolean) => (price && (seesMoney || own) ? fmt(BigInt(price), currency ?? "GBP") : null);
  const isMine = (h: { person_id: string | null; company_id: string | null }) => h.person_id === actor.personId || (!!h.company_id && h.company_id === actor.companyId);
  const handed: PanelBrick[] = hands.flatMap((h) => {
    const r = h.plan_id && h.seq !== null ? rowBy.get(`${h.plan_id}:${h.seq}`) : null, j = h.job_id ? jobBy.get(h.job_id) : null;
    if (!r && !j) return [];
    const own = isMine(h) || (h.plan_id && h.seq !== null ? mine.rows.has(`${h.plan_id}:${h.seq}`) : mine.jobs.has(h.job_id!));
    if (!runs && !own) return []; // the rest of the project's hands are for those who run it
    const to = h.person_id ? h.person_name ?? h.email?.split("@")[0] ?? null : h.company_name;
    return [{ key: h.id, handId: h.id, planId: h.plan_id, seq: h.seq, jobId: h.job_id, title: r?.title ?? j!.title, price: r ? priceOf(r.price, r.currency, own) : priceOf(j!.price, j!.currency, own), to, mine: own, draft: own && r && !r.postedJobId ? { scope: r.scope ?? null, criteria: r.criteria ?? [] } : null }];
  });
  const given = new Set(hands.map((h) => (h.plan_id ? `${h.plan_id}:${h.seq}` : `job:${h.job_id}`)));
  const free: PanelBrick[] = runs ? plans.flatMap((p) => rowsOf(p).filter((r) => !given.has(`${p.id}:${r.seq}`) && r.by !== "ai").map((r) => ({ key: `${p.id}:${r.seq}`, handId: null, planId: p.id, seq: r.seq, jobId: null, title: r.title, price: priceOf(r.price, r.currency, true), to: null, mine: false }))).slice(0, 60) : [];
  const panelPlans: PanelPlan[] | null = runs || !seesPlans ? null : plans.map((p) => ({
    id: p.id, title: p.title ?? p.objective.slice(0, 120),
    bricks: rowsOf(p).map((r) => { const own = mine.rows.has(`${p.id}:${r.seq}`); return { seq: r.seq, title: r.title, price: priceOf(r.price, r.currency, own), mine: own, posted: !!r.postedJobId }; }),
  }));
  const named = (x: { name: string | null; email: string }) => x.name ?? x.email.split("@")[0]!;
  return {
    me: { role, label: ROLE_LABEL[role], does: ROLE_DOES[role], closed: !!me.closed, sections: me.sections, owner: role === "owner", runs, ownerId: me.ownerId, companyId: me.companyId },
    people: on.people, companies: on.companies, handed, free, plans: panelPlans,
    suggestions: suggestions.map((s) => ({ id: s.id, title: s.title, why: s.why, by: named(s) })),
    comments: comments.map((c) => ({ id: c.id, body: c.body, by: named(c), at: c.created_at })),
  };
}

/** One line for the panel's fold. */
export const peopleLine = (p: PeoplePanel) => {
  const n = p.people.length + p.companies.length;
  return `${n} on it · you are ${p.me.role === "company" ? "an invited company" : `the ${p.me.label.toLowerCase()}`}${p.me.closed ? " · closed" : ""}${p.suggestions.length ? ` · ${p.suggestions.length} suggested` : ""}`;
};

/** Whether this reader may see the project's business memory: those who run it and members, and a viewer or company it is shared with. */
export const seesMemory = (p: PeoplePanel | null) => !!p && (p.me.runs || p.me.role === "member" || p.me.sections.includes("memory"));
