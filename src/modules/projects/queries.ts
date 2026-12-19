// A project's state is derived from its jobs and dependencies, never stored (SPEC §Projects · 2, 5, 8, U4, U5).
import { ventureBriefForModel } from "./venture-queries";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { Tx } from "@/core/db/client";
import { visibleTo, type Viewer } from "@/modules/jobs/queries";
import { faceSql } from "@/core/faces";
import { redactForViewer } from "@/core/visibility";
import { bump, stays } from "./reprice";
import { profileFacts } from "./profile";
import { sql } from "kysely";
import { fmt, toDecimalString } from "@/core/money";
import { businessChecksOf } from "./checks-queries";
import { documentsForModel } from "./document-queries";
import { workspaceOf } from "./workspace-queries";
import { workIdOf } from "./ui/map-model";
import { roleIn, handsOf, type RoleRead } from "./role-queries";

const DONE = new Set(["confirmed", "paid"]);
/** A step that ended without delivery and was not re-posted: it neither runs nor costs, so a project can still finish without it. */
const ENDED = new Set(["withdrawn", "expired", "handed_back"]);

export async function projectByCode(code: string, viewer: Viewer) {
  const p = await db().selectFrom("projects").innerJoin("companies as c", "c.id", "projects.company_id").selectAll("projects").select(["c.name as company_name", "c.handle as company_handle", faceSql("c.id").as("company_face")]).where("projects.code", "=", code.toUpperCase()).executeTakeFirst();
  if (!p) return null;
  const members = await db().selectFrom("project_members as m").innerJoin("companies as c", "c.id", "m.company_id").select(["m.company_id", "m.part", "m.state", "c.name", "c.handle", faceSql("c.id").as("face")]).where("m.project_id", "=", p.id).execute();
  // the person's part in the project (Checklist 96): a named member or viewer of the owning company reads it as that role, not as the company
  const role = viewer?.personId ? await roleIn(p.id, { personId: viewer.personId, companyId: viewer.companyId, role: await companyRoleOf(viewer, p.company_id) }) : null;
  const named = !!role?.explicit && (role.role === "member" || role.role === "viewer");
  const isOwner = !!viewer?.companyId && viewer.companyId === p.company_id && !named;
  const isMember = isOwner || named || members.some((m) => m.company_id === viewer?.companyId && m.state === "joined");
  const invitation = members.find((m) => m.company_id === viewer?.companyId && m.state === "invited") ?? null; // an invited company reads the page and answers on it (QA row 31)
  const jobs = await db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").innerJoin("fields as f", "f.id", "j.field_id").leftJoin("companies as h", "h.id", "j.holder_company_id")
    .select(["j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.deadline", "j.posted_at", "j.accepted_at", "j.delivered_at", "j.confirmed_at", "j.paid_at", "j.holder_company_id", "j.visibility", "pj.position", "f.name as field_name", "f.hue_room", "f.hue_deep", "h.name as holder_name", "h.handle as holder_handle", faceSql("h.id").as("holder_face")])
    .where("pj.project_id", "=", p.id).orderBy("pj.position").execute();
  // a viewer with no company holds nothing: null matched a job nobody has taken, and opened the project to anyone signed in (status report 2026-12-11, B12)
  const holds = viewer?.operator || isMember || !!invitation || !!role?.role || (!!viewer?.companyId && jobs.some((j) => j.holder_company_id === viewer.companyId));
  if (!holds) return null;
  const deps0 = await db().selectFrom("project_dependencies").select(["job_id", "depends_on_job_id"]).where("project_id", "=", p.id).execute();
  // each step keeps its own job's visibility: a holder of one step, an invited or a joined company sees the steps it could open anywhere
  // else; the rest are counted, never named, priced or dated (P2-12, SPEC §Projects; §Societies · U5). The owner posted every step.
  const seen = viewer?.operator || isOwner || named || !jobs.length ? null : new Set((await db().selectFrom("jobs").select("id").where("id", "in", jobs.map((j) => j.id)).where(visibleTo(viewer)).execute()).map((x) => x.id));
  const sees = (id: string) => !seen || seen.has(id);
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const hands = role?.role === "member" || role?.role === "company" || role?.role === "viewer" ? await handsOf(p.id, { personId: viewer!.personId, companyId: viewer!.companyId }) : null;
  const all = jobs.map((j) => {
    const waitsOn = deps0.filter((d) => d.job_id === j.id).map((d) => byId.get(d.depends_on_job_id)).filter((x): x is NonNullable<typeof x> => !!x);
    const blockedBy = waitsOn.filter((d) => !DONE.has(d.state));
    const derived = DONE.has(j.state) ? "done" : ENDED.has(j.state) ? "ended" : blockedBy.length ? "blocked" : j.state === "open" ? "open" : "running";
    // a member sees prices only on their own bricks; a viewer or an invited company only where the owner shares the money (Checklist 96)
    const priceHidden = !pricesFor(role, hands, j);
    return { ...j, price: priceHidden ? 0n : BigInt(j.price), priceHidden, waitsOn: waitsOn.filter((d) => sees(d.id)).map((d) => d.code), blockedBy: blockedBy.filter((d) => sees(d.id)).map((d) => d.code), unseenBlockers: blockedBy.filter((d) => !sees(d.id)).length, derived };
  });
  const rows = all.filter((j) => sees(j.id));
  const deps = deps0.filter((d) => sees(d.job_id) && sees(d.depends_on_job_id));
  const cost: Record<string, bigint> = {}, committed: Record<string, bigint> = {}, remaining: Record<string, bigint> = {};
  for (const r of rows) {
    if (ENDED.has(r.state) || r.priceHidden) continue; // a withdrawn, expired or handed-back step is not part of what the project costs or has left
    cost[r.currency] = (cost[r.currency] ?? 0n) + r.price;
    if (r.state !== "open") committed[r.currency] = (committed[r.currency] ?? 0n) + r.price;
    if (!DONE.has(r.state)) remaining[r.currency] = (remaining[r.currency] ?? 0n) + r.price;
  }
  // the project is named by what can move: a chain always has later steps waiting, so "blocked" is only when nothing is held or open
  const live = all.filter((r) => r.derived !== "ended");
  const state = live.length === 0 ? "forming" : live.every((r) => r.derived === "done") ? "done" : live.some((r) => r.derived === "running") ? "running" : live.some((r) => r.derived === "open") ? "open" : live.some((r) => r.derived === "blocked") ? "blocked" : "forming";
  const timeline = rows.flatMap((r) => [
    r.posted_at && { at: r.posted_at, what: "posted" }, r.accepted_at && { at: r.accepted_at, what: "accepted" },
    r.delivered_at && { at: r.delivered_at, what: "delivered" }, r.confirmed_at && { at: r.confirmed_at, what: "confirmed" }, r.paid_at && { at: r.paid_at, what: "settled" },
  ].filter((x): x is { at: Date; what: string } => !!x).map((x) => ({ ...x, code: r.code, title: r.title }))).sort((a, b) => a.at.getTime() - b.at.getTime());
  return { ...p, invitation, jobs: rows, unseen: all.length - rows.length, deps, members, state, totals: { cost, committed, remaining }, timeline, isOwner, isMember, role: role?.role ?? null, closed: !!p.closed_at };
}

/** The reader's company role where they read the owning company's project; another company's role does not count here. */
async function companyRoleOf(viewer: NonNullable<Viewer>, companyId: string): Promise<Actor["role"]> {
  if (viewer.companyId !== companyId) return null;
  if ("role" in viewer) return (viewer as { role: Actor["role"] }).role;
  return ((await db().selectFrom("memberships").select("role").where("person_id", "=", viewer.personId).where("company_id", "=", companyId).where("removed_at", "is", null).executeTakeFirst())?.role ?? null) as Actor["role"];
}

/** Whether this reader sees a job's price: those who run the project always; a member on the bricks given to them; a viewer or an invited
 *  company where the owner shares the money, and the company on its own bricks too. Read here, so a hidden price never leaves the server. */
function pricesFor(role: RoleRead | null, hands: { jobs: Set<string> } | null, j: { id: string }) {
  if (!role?.role || role.role === "owner" || role.role === "manager") return true;
  if (hands?.jobs.has(j.id)) return true;
  if (role.role === "member") return false;
  return role.sections.includes("money");
}

/** Who has taken this project's bricks and the average Trust Score of those who show one to this viewer (client call 2026-11-24, 01:04:44): only
 *  bricks the viewer can see, and a company's score only where its own audience lets this viewer read it. */
export async function takenBy(jobIds: string[], ownerCompanyId: string, viewer: Actor) {
  if (!jobIds.length) return { people: [], average: null };
  const rows = await db().selectFrom("jobs").innerJoin("companies as c", "c.id", "jobs.holder_company_id")
    .select(["c.id", "c.name", "c.handle", "c.score", faceSql("c.id").as("face")])
    .where("jobs.id", "in", jobIds).where("jobs.state", "in", ["accepted", "delivered", "disputed", "confirmed", "paid"]).where("jobs.holder_company_id", "<>", ownerCompanyId).where(visibleTo(viewer)).execute();
  const by = new Map<string, Omit<(typeof rows)[number], "score"> & { bricks: number; score: number | null }>();
  const shown = new Map((await redactForViewer(db(), viewer, [...new Map(rows.map((r) => [r.id, { id: r.id, score: r.score }])).values()])).map((c) => [c.id, c.score ?? null]));
  for (const r of rows) by.set(r.id, { id: r.id, name: r.name, handle: r.handle, face: r.face, bricks: (by.get(r.id)?.bricks ?? 0) + 1, score: shown.get(r.id) ?? null });
  const people = [...by.values()].sort((a, b) => b.bricks - a.bricks || a.name.localeCompare(b.name));
  const scored = people.filter((c): c is typeof c & { score: number } => c.score !== null);
  return { people, average: scored.length ? { value: Math.round(scored.reduce((t, c) => t + c.score, 0) / scored.length), n: scored.length } : null };
}

export async function projectsOf(companyId: string) {
  return db().selectFrom("projects").leftJoin(db().selectFrom("project_jobs").select(["project_id", db().fn.countAll<number>().as("n")]).groupBy("project_id").as("pj"), (j) => j.onRef("pj.project_id", "=", "projects.id"))
    .select(["projects.id", "projects.code", "projects.title", "projects.created_at", "pj.n"]).where("projects.company_id", "=", companyId).orderBy("projects.created_at", "desc").execute();
}

const LIVE = new Set(["open", "accepted", "delivered", "disputed"]);

/** The jobs of this company's projects (one, or all). */
export async function projectJobs(companyId: string, projectId?: string) {
  return db().selectFrom("project_jobs as pj").innerJoin("projects as p", "p.id", "pj.project_id").innerJoin("jobs as j", "j.id", "pj.job_id")
    .select(["p.id as project_id", "p.code as project_code", "p.title as project_title", "j.id", "j.code", "j.title", "j.state", "j.holder_company_id", "j.price", "j.currency", "j.deadline"])
    .where("p.company_id", "=", companyId).where("j.company_id", "=", companyId).$if(!!projectId, (q) => q.where("p.id", "=", projectId!)).orderBy("pj.position").limit(1000).execute();
}

/** The most of the project's state a turn of its conversation carries; the rest is read with studio_project. */
export const STATE_CHARS = 5_000;
type StateRow = { seq: number; title?: string; price?: string | null; currency?: string | null; postedJobId?: string | null; by?: string };
type Basis = { answers?: { effect?: string }[]; assumptions?: { about?: string; assumed?: string }[] } | null;
const line = (s: string | null | undefined, n: number) => { const t = (s ?? "").replace(/[#*_`>|]/g, " ").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/** Pure: the business's own website, when the project says it has one (Checklist 33: "if the website already exists, it offers to improve it, not
 *  build it again"): the website in the existing business's profile, else the first web address in its references, else the site the company's
 *  weekly check watches. Null when none is known. */
export function websiteOf(p: { business_profile?: unknown; reference_links?: unknown }, watched?: string | null): string | null {
  const prof = p.business_profile && typeof p.business_profile === "object" ? (p.business_profile as { website?: unknown }).website : null;
  const refs = Array.isArray(p.reference_links) ? (p.reference_links as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const site = [prof, refs.find((x) => /^https?:\/\//i.test(x.trim())), watched].find((x): x is string => typeof x === "string" && /^https?:\/\/\S+$/i.test(x.trim()));
  return site ? site.trim().slice(0, 300) : null;
}

/** The project as it stands, for every turn of its conversation (Kirill, Telegram 2026-12-07: a made website was offered again). */
export async function projectStateFor(projectId: string, actor: Actor): Promise<string> {
  const c = actor.companyId;
  if (!c) return "";
  const p = await db().selectFrom("projects").select(["id", "code", "business_profile", "reference_links"]).where("id", "=", projectId).where("company_id", "=", c).executeTakeFirst();
  if (!p) return "";
  const watch = await db().selectFrom("site_watches").select("site").where("company_id", "=", c).orderBy("created_at").executeTakeFirst();
  // QA 17 Dec E5: a company-wide watch has no project tie, so only the project's own profile or references claim its site
  const site = websiteOf(p);
  const watched = !site && watch ? `The company's weekly site check watches ${watch.site.slice(0, 300)}; nothing says it is this business's website.` : "";
  // the project's plans as its page reads them: its own, and those cut in its conversations (checks-queries)
  const plans = (await db().selectFrom("studio_plans as s").select(["s.id", "s.objective", "s.state", "s.rows", "s.budget_minor", "s.budget_currency", "s.basis", "s.assumed"]).where("s.company_id", "=", c)
    .where((eb) => eb.or([eb("s.project_id", "=", p.id), eb.exists(eb.selectFrom("assistant_threads as t").select("t.id").where("t.company_id", "=", c).where("t.project_id", "=", p.id).where(sql<boolean>`s.id = any(t.plan_ids)`))]))
    .orderBy("s.created_at", "desc").limit(12).execute()).reverse();
  const rowsOf = (x: { rows: unknown }) => (Array.isArray(x.rows) ? (x.rows as StateRow[]) : []);
  const jobIds = plans.flatMap((x) => rowsOf(x).flatMap((r) => (r.postedJobId ? [r.postedJobId] : [])));
  const [works, jobs, venture, checks, docs, ws, posted] = await Promise.all([
    plans.length ? db().selectFrom("studio_ai_works").select(["id", "plan_id", "seq", "title", "state", "version", "error", sql<string | null>`left(body, 400)`.as("head"), sql<string | null>`meta->>'name'`.as("name")])
      .where("company_id", "=", c).where("plan_id", "in", plans.map((x) => x.id)).where("state", "in", ["running", "done", "failed"]).orderBy("created_at", "desc").limit(300).execute() : [],
    jobIds.length ? db().selectFrom("jobs").select(["id", "code", "state"]).where("company_id", "=", c).where("id", "in", jobIds).execute() : [],
    ventureBriefForModel(p.id, c), businessChecksOf(p.id, actor), documentsForModel(c, p.id), workspaceOf(p.id, actor), projectJobs(c, p.id),
  ]);
  // the newest made version of each brick; a later run that failed or is still running never hides it
  const work = new Map<string, (typeof works)[number]>();
  for (const w of works) { const k = `${w.plan_id}:${w.seq}`; const had = work.get(k); if (!had || (had.state !== "done" && w.state === "done")) work.set(k, w); }
  // made and posted as the project page counts them (MadeHere, the Now strip), so a chat answer never disagrees with the page (QA 2026-12-10 #4)
  const made = ws.flatMap((w) => (w.bricks ?? [...w.done, ...w.market]).filter((b) => b.ai?.by === "ai" && b.ai.mode !== "preview" && !b.postedJobId && b.ai.work?.state === "done"));
  const facts = [`Made for this project (${made.length}): ${made.map((b) => `"${line(b.title, 60)}" /projects/${p.code}?open=${workIdOf(b.ai?.work?.href ?? null)}`).join("; ") || "nothing yet"}`,
    posted.length ? `Posted to the Market (${posted.length}): ${posted.map((j) => `${j.code} ${line(j.title, 50)} (${j.state})`).join("; ")}` : ""].filter(Boolean).join("\n").slice(0, 1400);
  const head = [site ? `The business's website already exists: ${site}` : watched, venture ? `Venture brief:\n${venture.slice(0, 1200)}` : "", facts].filter(Boolean).join("\n");
  const blocks = plans.map((pl) => {
    const basis = pl.basis as Basis; const out: string[] = [];
    out.push(`Plan "${line(pl.objective, 140)}" (${pl.state})${pl.budget_minor && pl.budget_currency ? `, budget ${fmt(pl.budget_minor, pl.budget_currency)}` : ""}`);
    const said = (basis?.answers ?? []).map((a) => line(a.effect, 160)).filter(Boolean).join("; ");
    if (said) out.push(`  The member's answers shaped it: ${said.slice(0, 600)}`);
    const assumed = line(pl.assumed, 300) || (basis?.assumptions ?? []).map((a) => line(`${a.about ?? ""}: ${a.assumed ?? ""}`, 120)).join("; ").slice(0, 300);
    if (assumed) out.push(`  Assumed: ${assumed}`);
    for (const r of rowsOf(pl)) {
      const w = work.get(`${pl.id}:${r.seq}`); const j = jobs.find((x) => x.id === r.postedJobId);
      const piece = !w ? "" : w.state === "done" ? ` · Pantara AI made "${line(w.title, 80)}" v${w.version}, /projects/${p.code}?open=${w.id}${line(w.name || w.head, 120) ? `: ${line(w.name || w.head, 120)}` : ""}`
        : w.state === "running" ? " · Pantara AI is making it now" : ` · Pantara AI did not finish it${w.error ? `: ${line(w.error, 120)}` : ""}`;
      out.push(`  ${r.seq}. ${line(r.title, 80)} · ${r.by === "ai" ? "Pantara AI" : r.by === "you" ? "the owner's own job, never posted" : "market"}${r.price && r.by !== "you" ? ` · ${toDecimalString(r.price)}${r.currency ? ` ${r.currency}` : ""}` : ""}${j ? ` · posted ${j.code}, ${j.state}` : ""}${piece}`);
    }
    return out.join("\n");
  });
  const tail = [checks?.length ? `Business checks: ${checks.map((k) => `${k.name} ${k.state} (${line(k.says, 80)})`).join("; ")}` : "", docs.length ? `Documents attached: ${docs.map((d) => line(d.name, 60)).join(", ")}` : ""].filter(Boolean).join("\n").slice(0, 900);
  // over the cap, the oldest plans go whole, never the newest's made lines (review 2026-12-08)
  let room = STATE_CHARS - head.length - tail.length - 80; const kept: string[] = [];
  for (const bl of [...blocks].reverse()) {
    if (bl.length <= room) { kept.unshift(bl); room -= bl.length + 1; continue; }
    if (!kept.length) kept.unshift(bl.slice(0, Math.max(0, room)).replace(/\n[^\n]*$/, "")); // the newest alone too long: cut at a line
    break;
  }
  const dropped = blocks.length - kept.length;
  const text = [head, dropped ? `${dropped} older plan${dropped === 1 ? "" : "s"} left out here; read them with studio_project` : "", ...kept, plans.length ? "" : "No plan yet.", tail]
    .filter(Boolean).join("\n").replace(/[<>]/g, " "); // read inside <record>: nothing of the member's closes it
  return text;
}

/** Everything a project's own conversation reads beyond its jobs: the brief, and every plan cut for it, not only the latest (client call 2026-11-13). */
export async function projectContext(companyId: string, projectId: string) {
  const [p, plans, venture] = await Promise.all([
    db().selectFrom("projects").select(["objective", "existing_business", "business_context", "business_profile", "reference_links"]).where("id", "=", projectId).where("company_id", "=", companyId).executeTakeFirst(),
    db().selectFrom("studio_plans").select(["id", "state", "objective", "rows", "created_at"]).where("project_id", "=", projectId).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(20).execute().then((r) => r.reverse()), // the newest 20, oldest first
    ventureBriefForModel(projectId, companyId),
  ]);
  if (!p) return null;
  // what Pantara AI made for each row, as the map reads it, so the chat and the map never disagree (user 2026-11-26)
  const works = plans.length ? await db().selectFrom("studio_ai_works").select(["plan_id", "seq", "state"]).where("company_id", "=", companyId).where("plan_id", "in", plans.map((pl) => pl.id)).where("state", "in", ["running", "done"]).execute() : [];
  const made = (planId: string, seq: number) => works.some((w) => w.plan_id === planId && w.seq === seq && w.state === "done") ? "made" : works.some((w) => w.plan_id === planId && w.seq === seq) ? "being made" : null;
  const links = Array.isArray(p.reference_links) ? (p.reference_links as unknown[]).filter((x): x is string => typeof x === "string") : [];
  return {
    brief: { objective: p.objective, ...(p.existing_business ? { existingBusiness: true, businessContext: p.business_context, business: profileFacts(p.business_profile) } : {}), ...(links.length ? { references: links } : {}), ...(venture ? { ventureBrief: venture } : {}) },
    plans: plans.map((pl) => ({ id: pl.id, state: pl.state, objective: pl.objective, rows: (pl.rows as { seq: number; title: string; price?: string | null; postedJobId?: string | null; by?: string }[]).map((r) => ({ seq: r.seq, title: r.title, price: r.price ?? null, posted: !!r.postedJobId, by: r.by === "ai" ? "Pantara AI" : "market", ...(made(pl.id, r.seq) ? { pantaraAi: made(pl.id, r.seq) } : {}) })) })),
  };
}

/** Open against in progress, nearest due date, and what is still to be paid. */
export function insight(rows: { state: string; price: bigint | string; currency: string; deadline: Date | null }[]) {
  const live = rows.filter((r) => LIVE.has(r.state));
  const worth = new Map<string, bigint>();
  for (const r of live) worth.set(r.currency, (worth.get(r.currency) ?? 0n) + BigInt(r.price));
  const due = live.flatMap((r) => (r.deadline ? [r.deadline] : [])).sort((a, b) => +a - +b)[0] ?? null;
  const open = live.filter((r) => r.state === "open").length;
  return { open, working: live.length - open, due, worth: [...worth] };
}

/** The company's projects with a job still to do or being done. */
export async function ongoingProjects(companyId: string) {
  const by = new Map<string, { id: string; code: string; title: string; rows: Awaited<ReturnType<typeof projectJobs>> }>();
  for (const r of await projectJobs(companyId)) {
    const p = by.get(r.project_id) ?? { id: r.project_id, code: r.project_code, title: r.project_title, rows: [] };
    p.rows.push(r); by.set(r.project_id, p);
  }
  return [...by.values()].filter((p) => p.rows.some((r) => LIVE.has(r.state))).map((p) => ({ id: p.id, code: p.code, title: p.title, ...insight(p.rows),
    done: p.rows.filter((r) => DONE.has(r.state)).length,
    jobs: p.rows.filter((r) => LIVE.has(r.state)).map((r) => ({ id: r.id, title: r.title, state: r.state, dueAt: r.deadline ? +r.deadline : null })) }));
}

/** Every project the company owns for the Studio's sidebar, newest first: one with no job yet, or with all its jobs done, is still
 *  the company's project (ongoingProjects left those out, so the sidebar read "Projects · 0"). */
export async function studioProjects(companyId: string) {
  const [projects, rows] = await Promise.all([
    db().selectFrom("projects").select(["id", "code", "title"]).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(100).execute(),
    projectJobs(companyId),
  ]);
  const by = new Map<string, typeof rows>();
  for (const r of rows) by.set(r.project_id, [...(by.get(r.project_id) ?? []), r]);
  const bricks = await projectBricks(companyId, projects, rows);
  return projects.map((p) => {
    const mine = by.get(p.id) ?? [];
    return { id: p.id, code: p.code, title: p.title, ...insight(mine), done: mine.filter((r) => DONE.has(r.state)).length,
      jobs: mine.filter((r) => LIVE.has(r.state)).map((r) => ({ id: r.id, title: r.title, state: r.state, dueAt: r.deadline ? +r.deadline : null })), bricks: bricks.get(p.id) ?? [] };
  });
}

export type SideBrick = { seq: number; title: string; ai: boolean; state: "build" | "making" | "made" | "to post" | string; href: string };
/** Each project's bricks for the Studio's sidebar, Pantara AI's first, then the market's (user 2026-11-26): from the project's latest plan. */
async function projectBricks(companyId: string, projects: { id: string; code: string }[], jobs: { id: string; code: string; state: string }[]): Promise<Map<string, SideBrick[]>> {
  const out = new Map<string, SideBrick[]>();
  if (!projects.length) return out;
  const plans = await db().selectFrom("studio_plans").select(["id", "project_id", "rows"]).where("company_id", "=", companyId).where("project_id", "in", projects.map((p) => p.id)).orderBy("created_at", "desc").execute();
  const latest = new Map<string, (typeof plans)[number]>();
  for (const pl of plans) if (pl.project_id && !latest.has(pl.project_id)) latest.set(pl.project_id, pl);
  const ids = [...latest.values()].map((pl) => pl.id);
  const works = ids.length ? await db().selectFrom("studio_ai_works").select(["id", "plan_id", "seq", "state"]).where("company_id", "=", companyId).where("plan_id", "in", ids).where("state", "in", ["running", "done"]).orderBy("created_at", "desc").execute() : [];
  const job = new Map(jobs.map((j) => [j.id, j]));
  for (const p of projects) {
    const pl = latest.get(p.id);
    const rows = (Array.isArray(pl?.rows) ? pl.rows : []) as { seq?: number; title?: string; by?: string; postedJobId?: string | null }[];
    const list: SideBrick[] = rows.filter((r) => typeof r.seq === "number" && r.title).map((r) => {
      const ai = r.by === "ai" && !r.postedJobId;
      const w = ai ? works.find((x) => x.plan_id === pl!.id && x.seq === r.seq) : undefined;
      const j = r.postedJobId ? job.get(r.postedJobId) : undefined;
      return { seq: r.seq!, title: r.title!, ai, state: ai ? (w?.state === "done" ? "made" : w ? "making" : "build") : j ? j.state : "to post",
        href: w?.state === "done" ? `/projects/${p.code}?open=${w.id}` : j ? `/jobs/${j.code}` : `/projects/${p.code}` };
    });
    out.set(p.id, [...list.filter((b) => b.ai), ...list.filter((b) => !b.ai)]);
  }
  return out;
}

/** Each job's new price under a price change, or why it stays. */
export async function repricePlan(companyId: string, projectId: string, percent: number) {
  const rows = await projectJobs(companyId, projectId);
  const holds = rows.length ? await db().selectFrom("holds").select(["job_id", "state", "rail_ref"]).where("job_id", "in", rows.map((r) => r.id)).where("state", "in", ["pending", "held", "frozen"]).execute() : [];
  return rows.map((r) => {
    const to = bump(BigInt(r.price), percent);
    const why = stays(r, holds.find((h) => h.job_id === r.id) ?? null) ?? (to === null ? "the new price would be out of range" : null);
    return { code: r.code, title: r.title, currency: r.currency, from: BigInt(r.price), to: why ? null : to, why };
  });
}

export async function invitationsFor(companyId: string) {
  return db().selectFrom("project_members as m").innerJoin("projects as p", "p.id", "m.project_id").innerJoin("companies as c", "c.id", "p.company_id")
    .select(["p.id", "p.code", "p.title", "m.part", "m.state", "c.name as owner_name", faceSql("c.id").as("owner_face")]).where("m.company_id", "=", companyId).orderBy("m.created_at", "desc").execute();
}

/** Projects another company runs where this company holds a step, joined or not: a holder is in the project by the work it took
 *  (SPEC §Projects · 2, 4; QA D8 — two held steps and "0 projects"). */
export async function heldIn(companyId: string) {
  return db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").innerJoin("projects as p", "p.id", "pj.project_id").innerJoin("companies as c", "c.id", "p.company_id")
    .select(["p.id", "p.code", "p.title", "c.name as owner_name", faceSql("c.id").as("owner_face")]).distinct()
    .where("j.holder_company_id", "=", companyId).where("p.company_id", "<>", companyId).execute();
}

/** For whoever can see a job: whether it is a step of a project and what it waits on that is not confirmed yet, so a company about to
 *  accept it knows before it does (SPEC §Projects · 2 "see which jobs are blocked"; QA D8). Jobs it waits on that this viewer may not
 *  see are counted, not named. Null when the job stands alone or nothing holds it back. */
export async function stepNote(jobId: string, viewer: Viewer, q: Tx | ReturnType<typeof db> = db()) {
  const link = await q.selectFrom("project_jobs").select(["project_id", "position"]).where("job_id", "=", jobId).executeTakeFirst();
  if (!link) return null;
  const [steps, waits] = await Promise.all([
    q.selectFrom("project_jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("project_id", "=", link.project_id).executeTakeFirstOrThrow(),
    q.selectFrom("project_dependencies as d").innerJoin("jobs", "jobs.id", "d.depends_on_job_id").select(["jobs.id", "jobs.code", "jobs.title", "jobs.state"])
      .where("d.project_id", "=", link.project_id).where("d.job_id", "=", jobId).where("jobs.state", "not in", [...DONE]).execute(),
  ]);
  if (!waits.length) return null;
  // the whole project's steps and links, to say whether what it waits on is itself waiting, and which step can be taken now (J-CPAAAKE:
  // step 9 of 9 named three steps, each waiting too, and nothing said where the chain could start)
  const [all, deps] = await Promise.all([
    q.selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select(["j.id", "j.code", "j.title", "j.state"]).where("pj.project_id", "=", link.project_id).orderBy("pj.position").execute(),
    q.selectFrom("project_dependencies").select(["job_id", "depends_on_job_id"]).where("project_id", "=", link.project_id).execute(),
  ]);
  const stateOf = new Map(all.map((j) => [j.id, j.state]));
  const waiting = (id: string) => deps.some((d) => d.job_id === id && !DONE.has(stateOf.get(d.depends_on_job_id) ?? ""));
  const seen = new Set((await q.selectFrom("jobs").select("id").where("id", "in", all.map((j) => j.id)).where(visibleTo(viewer)).execute()).map((x) => x.id));
  const named = waits.filter((w) => seen.has(w.id)).map((w) => ({ code: w.code, title: w.title, state: w.state, waiting: waiting(w.id) }));
  const startHere = all.filter((j) => j.id !== jobId && j.state === "open" && seen.has(j.id) && !waiting(j.id)).map((j) => ({ code: j.code, title: j.title }));
  const position = await q.selectFrom("project_jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("project_id", "=", link.project_id).where("position", "<=", link.position).executeTakeFirstOrThrow();
  return { step: Number(position.n), of: Number(steps.n), waitsOn: named, unseen: waits.length - named.length, startHere };
}

/** The sentence a blocked step carries: on the job page before Accept, and in what Accept says after. */
export function stepWords(n: NonNullable<Awaited<ReturnType<typeof stepNote>>>, held = false): string {
  const names = n.waitsOn.map((w) => `${w.code} "${w.title}"`);
  if (n.unseen) names.push(`${n.unseen} job${n.unseen === 1 ? "" : "s"} you cannot see`);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!;
  const until = `the work cannot start until ${names.length === 1 ? "that is" : "those are"} confirmed; you are told when it is unblocked`;
  // an open step that waits cannot be taken (26 C-12): a supplier must not hold work that cannot start
  return held ? `This is step ${n.step} of ${n.of} in a project, and it waits on ${list}, not confirmed yet. Hold it, but ${until}.`
    : `This is step ${n.step} of ${n.of} in a project, and it waits on ${list}, not confirmed yet. It can be taken once ${names.length === 1 ? "that is" : "those are"} confirmed; save it to find it again.`;
}
