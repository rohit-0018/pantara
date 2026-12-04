// The reads the record page needs beyond recordFor (legacy/src/app/record/[handle]/page.tsx, cut onto this app's tables): what the
// people who paid wrote when they ticked, the other direction (work this company accepted from others), the facts strip, the projects
// its work sits inside, the rooms it is in. Visibility stays recordFor's: the caller passes the viewer kind and the delivery ids
// recordFor already let through, and nothing here widens what a stranger reads.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { faceSql } from "@/core/faces";
import { redactForViewer, type ViewerKind } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { CAPITAL_FIELD } from "@/modules/jobs/queries";

const DONE = ["confirmed", "paid"] as const;
// Every read here credits the company for counter-signed work, so a job an operator closed on a dispute is left out (0024).

export type RecordExtras = Awaited<ReturnType<typeof recordExtras>>;

/** `shownJobIds` are the deliveries recordFor returned for this viewer; a note on a job the holder hid stays as hidden as the job. */
export async function recordExtras(companyId: string, kind: ViewerKind, shownJobIds: string[]) {
  const self = kind === "self" || kind === "operator";
  const signedIn = kind !== "public";
  const [notes, accepted, counts, rooms, projects, availability, openPosted] = await Promise.all([
    // the poster's own tick on each job this company held, with the sentence they wrote; the job page shows these lines to members
    // only, so a stranger reads none of them here either
    !signedIn ? [] : db().selectFrom("confirmations as c").innerJoin("jobs as j", "j.id", "c.job_id").innerJoin("companies as p", "p.id", "c.by_company_id")
      .select(["j.id as job_id", "j.code", "c.note", "c.at", "p.name", "p.handle", faceSql("p.id").as("face")])
      .whereRef("c.by_company_id", "=", "j.company_id").where("j.holder_company_id", "=", companyId).where("j.state", "in", [...DONE]).where("j.decided_by_operator", "=", false)
      .orderBy("c.at", "desc").limit(400).execute(),
    // the other direction: this company's tick on work somebody else held; a job its holder hid stays off for everyone but the poster
    !signedIn ? [] : db().selectFrom("confirmations as c").innerJoin("jobs as j", "j.id", "c.job_id").innerJoin("companies as h", "h.id", "j.holder_company_id")
      .select(["j.id", "j.code", "j.title", "c.note", "c.at", "h.name", "h.handle", faceSql("h.id").as("face")])
      .where("c.by_company_id", "=", companyId).whereRef("j.company_id", "=", "c.by_company_id").where("j.state", "in", [...DONE]).where("j.decided_by_operator", "=", false)
      .$if(!self, (q) => q.where(sql<boolean>`not exists (select 1 from record_hidden_jobs r where r.job_id = j.id and r.company_id = j.holder_company_id)`))
      .$if(!self, (q) => q.where("j.field_id", "<>", CAPITAL_FIELD)) // a raise is read only in the Capital tab (audit 2026-11-10, bug 1)
      .orderBy("c.at", "desc").limit(200).execute(),
    signedIn ? sql<{ issued: number; accepted: number; worked: number }>`
      select
        (select count(*) from jobs where company_id = ${companyId} and state <> 'draft')::int as issued,
        (select count(*) from jobs where company_id = ${companyId} and holder_company_id is not null and state in ('confirmed', 'paid') and not decided_by_operator)::int as accepted,
        (select count(distinct other) from (
          select company_id as other from jobs where holder_company_id = ${companyId} and state in ('confirmed', 'paid') and not decided_by_operator
          union select holder_company_id from jobs where company_id = ${companyId} and holder_company_id is not null and state in ('confirmed', 'paid') and not decided_by_operator
        ) x)::int as worked`.execute(db()).then((r) => r.rows[0] ?? null) : null,
    // room membership is read by members on the room's own page; a stranger never saw it, so a stranger does not see it here
    signedIn ? db().selectFrom("society_members as m").innerJoin("societies as s", "s.id", "m.society_id").select(["s.slug", "s.name"]).where("m.company_id", "=", companyId).where("m.left_at", "is", null).orderBy("s.name").execute() : [],
    // a project page opens only to its members, so the projects this work sits inside are the owner's to read
    self ? sql<{ code: string; title: string; mine: boolean; total: number; theirs: number; done: number }>`
      select p.code, p.title, p.company_id = ${companyId} as mine, count(*)::int as total,
        (count(*) filter (where j.holder_company_id = ${companyId} and j.state in ('confirmed', 'paid') and not j.decided_by_operator))::int as theirs,
        (count(*) filter (where j.state in ('confirmed', 'paid')))::int as done
      from projects p join project_jobs pj on pj.project_id = p.id join jobs j on j.id = pj.job_id
      where exists (select 1 from project_jobs q join jobs k on k.id = q.job_id where q.project_id = p.id and k.holder_company_id = ${companyId} and k.state in ('confirmed', 'paid') and not k.decided_by_operator)
      group by p.id order by max(j.confirmed_at) desc nulls last limit 40`.execute(db()).then((r) => r.rows) : [],
    self ? db().selectFrom("availability").select(["available", "fields", "note", "until"]).where("company_id", "=", companyId).executeTakeFirst() : null,
    self ? db().selectFrom("jobs").select(sql<number>`count(*)::int`.as("n")).where("company_id", "=", companyId).where("state", "=", "open").executeTakeFirst() : null,
  ]);
  const shown = new Set(shownJobIds);
  const said = notes.filter((n) => shown.has(n.job_id));
  // grouped by who wrote them: one client ticking nine jobs is a different fact from nine clients ticking one each
  const byWho = new Map<string, typeof said>();
  for (const n of said) byWho.set(n.handle, [...(byWho.get(n.handle) ?? []), n]);
  const voices = [...byWho.values()].map((rows) => {
    const sorted = [...rows].sort((a, z) => new Date(z.at).getTime() - new Date(a.at).getTime());
    return { name: rows[0]!.name, handle: rows[0]!.handle, face: rows[0]!.face, n: rows.length, first: sorted[sorted.length - 1]!.at, last: sorted[0]!.at, latest: sorted.find((r) => r.note) ?? sorted[0]! };
  }).sort((a, z) => z.n - a.n || new Date(z.last).getTime() - new Date(a.last).getTime());
  return {
    voices, acceptances: said.length,
    accepted,
    counts: counts ? { issued: Number(counts.issued), accepted: Number(counts.accepted), worked: Number(counts.worked) } : null,
    rooms,
    projects: projects.map((p) => ({ ...p, total: Number(p.total), theirs: Number(p.theirs), done: Number(p.done) })),
    availability: availability ?? null,
    openPosted: openPosted ? Number(openPosted.n) : null,
  };
}

/** The score of each company that ticked work on the wall, as that company shows its score to this viewer (the same rule as every list):
 *  a company that keeps its score from the viewer comes back null. A preview reads as a stranger, so it never shows more than one would. */
export async function posterScores(viewer: Actor | null, handles: string[]): Promise<Map<string, number | null>> {
  if (handles.length === 0) return new Map();
  const rows = await db().selectFrom("companies").select(["id", "handle", "score"]).where("handle", "in", [...new Set(handles)]).execute();
  const seen = await redactForViewer(db(), viewer, rows);
  return new Map(seen.map((c) => [c.handle, c.score ?? null]));
}

/** The availability flag for the record's header, under the directory's own rule: set, not past its date, and the company listed (SPEC l.393). */
/** Following a company (client call 2026-11-26, 36:45): how many companies follow it, and whether the viewer's does. A follow is a Wire
 *  topic (`company:<id>`, feed.follow), so the count is public, as a follower count is. */
/** Whether the viewer follows this company, and the profile's three counts as a social page shows them (the owner 2026-12-04: "just show
 *  posts, followers, following"): its posts on the Wire that start a thread, the companies following it, the companies it follows. */
export async function followOf(companyId: string, viewerCompanyId: string | null): Promise<{ on: boolean; followers: number; following: number; posts: number }> {
  const topic = `company:${companyId}`;
  const [n, mine, follows, posts] = await Promise.all([
    db().selectFrom("topic_follows").select(sql<number>`count(*)`.as("n")).where("topic", "=", topic).executeTakeFirst(),
    viewerCompanyId ? db().selectFrom("topic_follows").select("topic").where("topic", "=", topic).where("company_id", "=", viewerCompanyId).executeTakeFirst() : Promise.resolve(undefined),
    db().selectFrom("topic_follows").select(sql<number>`count(*)`.as("n")).where("company_id", "=", companyId).where("topic", "like", "company:%").executeTakeFirst(),
    db().selectFrom("posts").select(sql<number>`count(*)`.as("n")).where("company_id", "=", companyId).where("parent_id", "is", null).where("deleted_at", "is", null).executeTakeFirst(),
  ]);
  return { on: !!mine, followers: Number(n?.n ?? 0), following: Number(follows?.n ?? 0), posts: Number(posts?.n ?? 0) };
}

export async function availabilityShown(companyId: string) {
  return (await db().selectFrom("availability as a").innerJoin("companies as c", "c.id", "a.company_id").select(["a.note", "a.until"])
    .where("a.company_id", "=", companyId).where("a.available", "=", true).where((eb) => eb.or([eb("a.until", "is", null), eb("a.until", ">=", sql<Date>`current_date`)]))
    .where("c.in_directory", "=", true).where("c.state", "=", "active").executeTakeFirst()) ?? null;
}
