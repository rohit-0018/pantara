// Reads for other AI tools' keys and the work they sent (Checklist Part 5 item 75). A key reads only the work it sent itself; the owner's
// Settings reads the company's keys, never their secrets (only the first characters are kept in the clear).
import { db } from "@/core/db/client";

export type KeyView = { id: string; name: string; prefix: string; mayPost: boolean; createdAt: Date; lastUsedAt: Date | null; revokedAt: Date | null; by: string | null; sent: number };

export async function keysOf(companyId: string | null): Promise<KeyView[]> {
  if (!companyId) return [];
  const rows = await db().selectFrom("api_keys as k").leftJoin("persons as p", "p.id", "k.person_id")
    .select(["k.id", "k.name", "k.prefix", "k.may_post", "k.created_at", "k.last_used_at", "k.revoked_at", "p.name as by",
      (eb) => eb.selectFrom("api_work as w").select((x) => x.fn.countAll<string>().as("n")).whereRef("w.key_id", "=", "k.id").as("sent")])
    .where("k.company_id", "=", companyId).orderBy("k.revoked_at", (o) => o.nullsFirst()).orderBy("k.created_at", "desc").limit(50).execute();
  return rows.map((r) => ({ id: r.id, name: r.name, prefix: r.prefix, mayPost: r.may_post, createdAt: r.created_at, lastUsedAt: r.last_used_at, revokedAt: r.revoked_at, by: r.by, sent: Number(r.sent ?? 0) }));
}

export type WorkView = { id: string; title: string; sentAt: Date; state: "waiting_for_owner" | "posted"; draftId: string | null; job: { id: string; code: string; state: string } | null };

/** One piece of work this key sent, or null for any other id: a key never reads another key's work, nor the company's other jobs. */
export async function workOf(workId: string, keyId: string): Promise<WorkView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(workId)) return null;
  const w = await db().selectFrom("api_work as w").leftJoin("jobs as j", "j.id", "w.job_id").select(["w.id", "w.title", "w.created_at", "w.draft_id", "j.id as job_id", "j.code", "j.state"])
    .where("w.id", "=", workId).where("w.key_id", "=", keyId).executeTakeFirst();
  if (!w) return null;
  return { id: w.id, title: w.title, sentAt: w.created_at, draftId: w.job_id ? null : w.draft_id, state: w.job_id ? "posted" : "waiting_for_owner", job: w.job_id ? { id: w.job_id, code: w.code!, state: w.state! } : null };
}

/** The work this key sent, newest first. */
export async function workSent(keyId: string, limit = 50): Promise<WorkView[]> {
  const rows = await db().selectFrom("api_work as w").leftJoin("jobs as j", "j.id", "w.job_id").select(["w.id", "w.title", "w.created_at", "w.draft_id", "j.id as job_id", "j.code", "j.state"])
    .where("w.key_id", "=", keyId).orderBy("w.created_at", "desc").limit(limit).execute();
  return rows.map((w) => ({ id: w.id, title: w.title, sentAt: w.created_at, draftId: w.job_id ? null : w.draft_id, state: w.job_id ? "posted" as const : "waiting_for_owner" as const, job: w.job_id ? { id: w.job_id, code: w.code!, state: w.state! } : null }));
}
