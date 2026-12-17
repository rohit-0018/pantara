// The readiness check (Checklist 52, design/53): before a job reaches a person it has a short brief on the business, Pantara AI's draft
// where there can be one, the access it needs, a clear "done" checklist, a fixed price with the money held, and a deadline. The judging is
// pure; the facts are read here because jobs, the Studio and the project page all ask it, and none of them may import the others.
import { createHash } from "node:crypto";
import { sql, type Kysely } from "kysely";
import type { DB } from "./db/types";
import { aiMode, rowFacts } from "./engine/cut";
import { fmt } from "./money";
import { accessNeeds, type AccessLine, type Connector } from "./access-needs";

export { accessNeeds, type AccessLine, type Connector };

export type ReadyKey = "brief" | "draft" | "access" | "done" | "price" | "deadline";
/** ok: in place · missing: holds the job back · waiting: on its way (Pantara AI is making it, the money comes when someone is approved) · not_needed */
export type ReadyState = "ok" | "missing" | "waiting" | "not_needed";
export type ReadyItem = { key: ReadyKey; label: string; state: ReadyState; says: string; /** what the owner does about it, when missing */ fix: string | null };
/** post: before the job goes on the Market · start: before a worker is approved and the job reaches them */
export type Stage = "post" | "start";
export type Hold = "on_post" | "on_accept" | "none";

export type BriefFacts = { business: string; about: string[]; tone: string[]; keep: string[] };
export type DraftFacts = { possible: boolean; state: "done" | "running" | "failed" | "none"; workId: string | null; planId: string | null; title: string | null; excerpt: string | null; kind: string | null };
export type ReadyFacts = {
  brief: BriefFacts; draft: DraftFacts;
  access: { lines: AccessLine[]; /** the owner set the lines (an empty list then means nothing is needed) */ set: boolean; live: Record<Connector, boolean> };
  criteria: number; price: bigint; currency: string; hold: Hold; /** the hold's state, when there is one */ held: string | null; deadline: Date | null;
};
export type Readiness = { ready: boolean; items: ReadyItem[]; /** the labels of what holds it back, in order */ missing: string[] };

const LABEL: Record<ReadyKey, string> = { brief: "A brief on the business", draft: "Pantara AI's draft", access: "Access", done: "A clear “done” checklist", price: "A fixed price, held", deadline: "A deadline" };
/** What must be in place before each stage; the rest is shown, not required. */
const NEEDED: Record<Stage, ReadyKey[]> = { post: ["done", "price", "deadline"], start: ["brief", "draft", "access", "done", "price", "deadline"] };

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Is the line given: ticked by the owner, or reached through a connection that is live on Pantara. */
export const accessGiven = (l: AccessLine, live: Record<Connector, boolean>) => l.given || (!!l.connector && live[l.connector]);

/** Judge the facts for a stage. `outside`: the owner chose to pay outside Pantara, which they may (the money item then holds nothing back
 *  for their own approval); Pantara AI never approves such a job by itself. */
export function judge(f: ReadyFacts, stage: Stage, opts: { outside?: "allowed" } = {}): Readiness {
  const items: ReadyItem[] = [];
  const b = f.brief, noAbout = !b.about.length, noTone = !b.tone.length;
  items.push(noAbout || noTone
    ? { key: "brief", label: LABEL.brief, state: "missing", says: `Missing ${list([noAbout ? "what the business does" : "", noTone ? "how it sounds (its tone)" : ""].filter(Boolean))}, so the worker would have to ask.`, fix: `Add ${noAbout && noTone ? "a line on what your business does and one on how it sounds" : noAbout ? "a line on what your business does" : "a line on how your business sounds"} to its memory.` }
    : { key: "brief", label: LABEL.brief, state: "ok", says: `What ${b.business} does and how it sounds${b.keep.length ? ", with what to keep to" : ""}.`, fix: null });
  const d = f.draft;
  items.push(!d.possible ? { key: "draft", label: LABEL.draft, state: "not_needed", says: "No draft for this kind of work: they start from the brief.", fix: null }
    : d.state === "done" ? { key: "draft", label: LABEL.draft, state: "ok", says: `${d.title ? `“${d.title}” is made` : "Made"}: they finish, correct and sign off.`, fix: null }
    : d.state === "running" ? { key: "draft", label: LABEL.draft, state: "waiting", says: "Pantara AI is making it now.", fix: null }
    : { key: "draft", label: LABEL.draft, state: "missing", says: d.state === "failed" ? "Pantara AI's first version did not finish." : "Pantara AI can make a first version, and it is not made yet.", fix: "Start it from the plan, so the worker finishes it rather than starting from nothing." });
  const lines = f.access.lines, open = lines.filter((l) => !accessGiven(l, f.access.live));
  items.push(!lines.length ? { key: "access", label: LABEL.access, state: "not_needed", says: "Nothing to log in to.", fix: null }
    : !open.length ? { key: "access", label: LABEL.access, state: "ok", says: `Given: ${list(lines.map((l) => l.what.toLowerCase()))}.`, fix: null }
    : { key: "access", label: LABEL.access, state: stage === "post" ? "waiting" : "missing", says: `Not given yet: ${list(open.map((l) => l.what.toLowerCase()))}.`, fix: "Give it through your connections or directly, then tick it on the job page." });
  items.push(f.criteria > 0 ? { key: "done", label: LABEL.done, state: "ok", says: `${f.criteria} ${f.criteria === 1 ? "check" : "checks"}, so there is nothing to argue about.`, fix: null }
    : { key: "done", label: LABEL.done, state: "missing", says: "No checks say what done means.", fix: "Write what done means, one check per line." });
  const price = fmt(f.price, f.currency);
  items.push(f.price <= 0n ? { key: "price", label: LABEL.price, state: "missing", says: "No price is set.", fix: "Set a fixed price." }
    : f.held === "held" || f.held === "released" ? { key: "price", label: LABEL.price, state: "ok", says: `${price}, held by Pantara.`, fix: null }
    : f.hold === "none" ? { key: "price", label: LABEL.price, state: opts.outside === "allowed" ? "ok" : "missing", says: `${price}, paid outside Pantara: nothing is held.`, fix: opts.outside === "allowed" ? null : "Hold the money through Pantara, or approve someone yourself." }
    : f.hold === "on_post" ? { key: "price", label: LABEL.price, state: stage === "post" ? "waiting" : "missing", says: `${price}, to be paid in now.`, fix: "Pay it in from the job page." }
    : f.held === "pending" ? { key: "price", label: LABEL.price, state: "waiting", says: `${price}, waiting to be paid in.`, fix: "Pay it in from the job page." }
    : { key: "price", label: LABEL.price, state: "ok", says: `${price}, held the moment someone is approved.`, fix: null });
  items.push(f.deadline ? { key: "deadline", label: LABEL.deadline, state: "ok", says: `By ${f.deadline.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}.`, fix: null }
    : { key: "deadline", label: LABEL.deadline, state: "missing", says: "No deadline is set.", fix: "Set the date it is due." });
  const missing = items.filter((i) => NEEDED[stage].includes(i.key) && i.state === "missing").map((i) => i.label);
  return { ready: !missing.length, items, missing };
}

/** The readiness in a sentence for a refusal or a to-do line: "Not ready: missing a brief on the business and a deadline." */
export const notReadyWords = (r: Readiness) => `Not ready to reach a person: it needs ${list(r.missing.map((m) => m.charAt(0).toLowerCase() + m.slice(1)))}.`;

/** The stored lines, read loosely; null when never set. */
export function accessOf(v: unknown): AccessLine[] | null {
  if (!Array.isArray(v)) return null;
  return v.flatMap((x) => (x && typeof x === "object" && typeof (x as { what?: unknown }).what === "string"
    ? [{ what: String((x as { what: string }).what).slice(0, 120), connector: ["google", "x"].includes(String((x as { connector?: unknown }).connector)) ? ((x as { connector: Connector }).connector) : null, given: (x as { given?: unknown }).given === true }]
    : [])).slice(0, 8);
}

/** The terms the owner confirms, and their version: the same words always make the same version, so a dispute can name what was read. */
export type Terms = { title: string; deliverables: string; criteria: string[]; measures: string[]; price: string; currency: string; deadline: string | null };
export function termsVersion(t: Terms): string {
  const canon = JSON.stringify([t.title.trim(), t.deliverables.trim(), t.criteria.map((c) => c.trim()), t.measures.map((m) => m.trim()), t.price, t.currency, t.deadline]);
  return createHash("sha256").update(canon).digest("hex").slice(0, 16);
}

const clip = (s: string, n = 300) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/** The brief a worker gets: the business's own memory (its facts, tone and rules) and the sections of the project's brief the owner shares. */
export async function briefFacts(q: Kysely<DB>, companyId: string, projectId: string | null): Promise<BriefFacts> {
  const [co, notes, vb] = await Promise.all([
    q.selectFrom("companies").select("name").where("id", "=", companyId).executeTakeFirst(),
    q.selectFrom("business_notes").select(["kind", "body"]).where("company_id", "=", companyId).where("deleted_at", "is", null).orderBy("updated_at", "desc").limit(40).execute(),
    projectId ? q.selectFrom("venture_briefs").select(["what", "audience", "positioning", "voice", "brand_name", "shared"]).where("project_id", "=", projectId).where("company_id", "=", companyId).executeTakeFirst() : Promise.resolve(undefined),
  ]);
  const shared = new Set(vb?.shared ?? []);
  const sec = (k: "what" | "audience" | "positioning" | "voice" | "brand_name") => (vb && shared.has(k) && vb[k]?.trim() ? [clip(vb[k]!.trim())] : []);
  const of = (...kinds: string[]) => notes.filter((n) => kinds.includes(n.kind)).map((n) => clip(n.body));
  return {
    business: vb && shared.has("brand_name") && vb.brand_name?.trim() ? vb.brand_name.trim() : co?.name ?? "the business",
    about: [...sec("what"), ...sec("audience"), ...sec("positioning"), ...of("fact")].slice(0, 8),
    tone: [...sec("voice"), ...of("brand", "preference")].slice(0, 6),
    keep: of("rule").slice(0, 6),
  };
}

type Row = { seq?: unknown; title?: unknown; fieldId?: unknown; typeCode?: unknown; ai?: { kind?: unknown } | null; scope?: unknown; workTitle?: unknown; by?: unknown; dependsOn?: unknown; postedJobId?: unknown };
/** Pantara AI's draft for one plan row: possible when the row has a first version Pantara AI makes beside it (a preview) or waits on a piece
 *  Pantara AI makes; its state is that piece's latest run. */
export async function draftForRow(q: Kysely<DB>, companyId: string, planId: string, rows: unknown, seq: number): Promise<DraftFacts> {
  const all = (Array.isArray(rows) ? rows : []) as Row[];
  const r = all.find((x) => x?.seq === seq);
  const none: DraftFacts = { possible: false, state: "none", workId: null, planId, title: null, excerpt: null, kind: null };
  if (!r) return none;
  const facts = (x: Row) => rowFacts({ typeCode: typeof x.typeCode === "string" ? x.typeCode : null, ai: x.ai ?? null, scope: typeof x.scope === "string" ? x.scope : null, workTitle: typeof x.workTitle === "string" ? x.workTitle : null });
  const preview = aiMode(String(r.fieldId ?? ""), String(r.title ?? ""), facts(r)) === "preview" && !!r.ai;
  const deps = (Array.isArray(r.dependsOn) ? r.dependsOn : []).filter((d) => all.some((x) => x?.seq === d && x.by === "ai"));
  const seqs = [...(preview ? [seq] : []), ...deps].filter((s): s is number => typeof s === "number");
  if (!seqs.length) return none;
  const works = await q.selectFrom("studio_ai_works").select(["id", "state", "title", "body", "kind", "seq"]).where("plan_id", "=", planId).where("company_id", "=", companyId).where("seq", "in", seqs).where("state", "in", ["running", "done", "failed"]).orderBy("created_at", "desc").limit(20).execute();
  const done = works.find((w) => w.state === "done");
  const state = done ? "done" : works.some((w) => w.state === "running") ? "running" : works.some((w) => w.state === "failed") ? "failed" : "none";
  return { possible: true, state, workId: done?.id ?? null, planId, title: done?.title ?? null, excerpt: done?.body ? clip(done.body.replace(/```[\s\S]*?```/g, "").trim(), 600) : null, kind: done?.kind ?? null };
}

/** Which of the business's connections are live on Pantara: a line reached through one is given. */
export async function liveConnections(q: Kysely<DB>, companyId: string): Promise<Record<Connector, boolean>> {
  const members = (t: "google_connections" | "x_connections") => sql<boolean>`exists (select 1 from ${sql.table(t)} c join memberships m on m.person_id = c.person_id where m.company_id = ${companyId} and m.removed_at is null and c.state = 'live')`;
  const r = await q.selectNoFrom([members("google_connections").as("google"), members("x_connections").as("x")]).executeTakeFirst();
  return { google: !!r?.google, x: !!r?.x };
}

/** Everything the check reads for a posted job; null when there is no such job. */
export async function readyFactsOfJob(q: Kysely<DB>, jobId: string): Promise<ReadyFacts | null> {
  const j = await q.selectFrom("jobs").select(["id", "company_id", "title", "description", "price", "currency", "deadline", "criteria", "payment_terms", "access", "project_id"]).where("id", "=", jobId).executeTakeFirst();
  if (!j) return null;
  const projectId = j.project_id ?? (await q.selectFrom("project_jobs").select("project_id").where("job_id", "=", jobId).executeTakeFirst())?.project_id ?? null;
  const plan = await q.selectFrom("studio_plans").select(["id", "rows"]).where("company_id", "=", j.company_id).where(sql<boolean>`rows @> ${JSON.stringify([{ postedJobId: jobId }])}::jsonb`).limit(1).executeTakeFirst();
  const seq = plan ? ((plan.rows as Row[]).find((r) => r?.postedJobId === jobId)?.seq as number | undefined) : undefined;
  const [brief, draft, live, hold] = await Promise.all([
    briefFacts(q, j.company_id, projectId),
    plan && typeof seq === "number" ? draftForRow(q, j.company_id, plan.id, plan.rows, seq) : Promise.resolve<DraftFacts>({ possible: false, state: "none", workId: null, planId: null, title: null, excerpt: null, kind: null }),
    liveConnections(q, j.company_id),
    q.selectFrom("holds").select("state").where("job_id", "=", jobId).executeTakeFirst(),
  ]);
  const stored = accessOf(j.access);
  const terms = (j.payment_terms ?? {}) as { hold?: string };
  return {
    brief, draft,
    access: { lines: stored ?? accessNeeds(`${j.title} ${j.description ?? ""}`), set: stored !== null, live },
    criteria: Array.isArray(j.criteria) ? j.criteria.length : 0, price: BigInt(j.price), currency: j.currency,
    hold: terms.hold === "on_post" || terms.hold === "none" ? terms.hold : "on_accept", held: hold?.state ?? null, deadline: j.deadline,
  };
}
