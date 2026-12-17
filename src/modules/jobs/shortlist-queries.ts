// The shortlist's reads (Checklist 59.2): the facts on each company that asked, as the job's owner may see them, and the stored shortlist
// for the job's own company. Visibility: the shortlist is the poster's alone; a score the company hides from the owner is not used.
import { sql, type Kysely } from "kysely";
import { db } from "@/core/db/client";
import type { DB } from "@/core/db/types";
import type { Actor } from "@/core/session";
import { redactForViewer } from "@/core/visibility";
import { knownThrough } from "@/core/synergy";
import type { Asker } from "./shortlist";

const NOBODY = "00000000-0000-0000-0000-000000000000";

/** Everyone with a standing ask or offer on the job, with what their records say and how they are linked to its owner. */
export async function askersOf(q: Kysely<DB>, jobId: string): Promise<{ job: { price: bigint; fieldName: string | null; companyId: string }; askers: Asker[] } | null> {
  const job = await q.selectFrom("jobs as j").leftJoin("fields as f", "f.id", "j.field_id").select(["j.id", "j.company_id", "j.price", "j.field_id", "f.name as field_name"]).where("j.id", "=", jobId).executeTakeFirst();
  if (!job) return null;
  const offers = await q.selectFrom("counter_offers as o").innerJoin("companies as c", "c.id", "o.by_company_id").select(["o.id", "o.by_company_id", "o.price", "o.created_at", "c.name", "c.score"])
    .where("o.job_id", "=", jobId).where("o.state", "=", "proposed").orderBy("o.created_at").limit(50).execute();
  const head = { price: BigInt(job.price), fieldName: job.field_name, companyId: job.company_id };
  if (!offers.length) return { job: head, askers: [] };
  const ids = offers.map((o) => o.by_company_id), owner = job.company_id;
  const [done, pairs, ownVouch, partnerVouch, rooms, invited, scores, known] = await Promise.all([
    q.selectFrom("jobs").select(["holder_company_id", "field_id", sql<boolean>`delivered_at is not null and deadline is not null and delivered_at > deadline`.as("late"), sql<boolean>`deadline is not null and delivered_at is not null`.as("timed")])
      .where("holder_company_id", "in", ids).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false).limit(5000).execute(),
    q.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("state", "in", ["confirmed", "paid"]).where((eb) => eb.or([eb.and([eb("company_id", "=", owner), eb("holder_company_id", "in", ids)]), eb.and([eb("holder_company_id", "=", owner), eb("company_id", "in", ids)])])).execute(),
    q.selectFrom("vouches").select("to_company_id").where("from_company_id", "=", owner).where("to_company_id", "in", ids).where("state", "=", "confirmed").where("ended_at", "is", null).execute(),
    q.selectFrom("vouches as v").select(["v.to_company_id", "v.from_company_id"]).where("v.to_company_id", "in", ids).where("v.state", "=", "confirmed").where("v.ended_at", "is", null).where("v.from_company_id", "!=", owner)
      .where((eb) => eb.exists(eb.selectFrom("jobs as w").select("w.id").where("w.state", "in", ["confirmed", "paid"]).where((x) => x.or([x.and([x("w.company_id", "=", owner), x("w.holder_company_id", "=", x.ref("v.from_company_id"))]), x.and([x("w.holder_company_id", "=", owner), x("w.company_id", "=", x.ref("v.from_company_id"))])])))).execute(),
    q.selectFrom("society_members as a").innerJoin("society_members as b", "b.society_id", "a.society_id").select("b.company_id").where("a.company_id", "=", owner).where("a.left_at", "is", null).where("b.left_at", "is", null).where("b.company_id", "in", ids).execute(),
    q.selectFrom("job_invitations").select("company_id").where("job_id", "=", jobId).where("company_id", "in", ids).execute(),
    redactForViewer(q, { personId: NOBODY, companyId: owner, operator: false }, offers.map((o) => ({ id: o.by_company_id, score: o.score }))),
    knownThrough(q, owner, ids), // who the owner added, and Synergy's links to them, as the owner may see them (design/59)
  ]);
  const seen = new Map(scores.map((s) => [s.id, s.score ?? null]));
  const askers = offers.map((o): Asker => {
    const mine = done.filter((d) => d.holder_company_id === o.by_company_id);
    return {
      companyId: o.by_company_id, offerId: o.id, name: o.name, askedAt: new Date(o.created_at), score: seen.get(o.by_company_id) ?? null,
      confirmed: mine.length, inField: mine.filter((d) => d.field_id === job.field_id).length, onTime: mine.filter((d) => d.timed && !d.late).length, late: mine.filter((d) => d.late).length,
      withOwner: pairs.filter((p) => p.holder_company_id === o.by_company_id || p.company_id === o.by_company_id).length,
      vouchedByOwner: ownVouch.some((v) => v.to_company_id === o.by_company_id),
      vouchedByPartners: new Set(partnerVouch.filter((v) => v.to_company_id === o.by_company_id).map((v) => v.from_company_id)).size,
      sameSociety: rooms.some((r) => r.company_id === o.by_company_id), invited: invited.some((i) => i.company_id === o.by_company_id),
      price: o.price !== null && BigInt(o.price) !== BigInt(job.price) ? BigInt(o.price) : null,
      known: known.get(o.by_company_id) ?? null,
    };
  });
  return { job: head, askers };
}

export type ShortlistRow = { companyId: string; offerId: string; name: string; handle: string; rank: number; reasons: string[] };

/** The job's shortlist, best first, for its own company only (the poster). */
export async function shortlistOf(jobId: string, viewer: Pick<Actor, "companyId"> | null): Promise<ShortlistRow[]> {
  if (!viewer?.companyId) return [];
  const rows = await db().selectFrom("job_shortlists as s").innerJoin("jobs as j", "j.id", "s.job_id").innerJoin("companies as c", "c.id", "s.company_id")
    .select(["s.company_id", "s.offer_id", "s.rank", "s.reasons", "c.name", "c.handle"]).where("s.job_id", "=", jobId).where("j.company_id", "=", viewer.companyId).orderBy("s.rank").limit(20).execute();
  return rows.map((r) => ({ companyId: r.company_id, offerId: r.offer_id, name: r.name, handle: r.handle, rank: r.rank, reasons: Array.isArray(r.reasons) ? (r.reasons as string[]) : [] }));
}
