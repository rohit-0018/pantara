// Background jobs owned by accounts: the export file and the deletion run (SPEC §Account · U7).
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { storage } from "@/core/ports/storage";
import { sha256 } from "@/core/secret";
import { revokeAllSessions } from "@/core/session";
import { notify } from "@/core/notify";
import { closingPlan, closingBlocked } from "./closing";
import "./mail";
import { passRunning } from "@/modules/societies/events";

const TABLES: { table: string; col: string }[] = [
  { table: "persons", col: "id" }, { table: "sessions", col: "person_id" }, { table: "terms_acceptances", col: "person_id" },
  { table: "consents", col: "person_id" }, { table: "social_links", col: "person_id" }, { table: "login_links", col: "person_id" }, { table: "social_cards", col: "person_id" }, { table: "notifications", col: "person_id" },
  { table: "notification_prefs", col: "person_id" }, { table: "memberships", col: "person_id" }, { table: "events", col: "actor_person_id" },
  { table: "identity_checks", col: "person_id" }, { table: "messages", col: "person_id" }, { table: "posts", col: "person_id" }, { table: "support_tickets", col: "person_id" },
  { table: "price_views", col: "person_id" }, { table: "saved_jobs", col: "person_id" }, { table: "data_exports", col: "person_id" }, { table: "files", col: "owner_person_id" },
  // what the person did on the company's work, by their own hand (26 C-28; SPEC L16 "everything the platform holds about them")
  { table: "counter_offers", col: "by_person_id" }, { table: "confirmations", col: "by_person_id" }, { table: "criterion_ticks", col: "by_person_id" },
  { table: "job_questions", col: "asked_by_person_id" }, { table: "job_drafts", col: "person_id" }, { table: "vouches", col: "offered_by_person_id" },
  { table: "studio_plans", col: "person_id" }, { table: "assistant_threads", col: "person_id" }, { table: "saved_searches", col: "person_id" }, { table: "price_alerts", col: "person_id" },
  { table: "appeals", col: "by_person_id" }, { table: "reports", col: "by_person_id" },
];

registerJob("accounts.export", async (payload) => {
  const { exportId, personId } = payload as { exportId: string; personId: string };
  await db().updateTable("data_exports").set({ state: "running" }).where("id", "=", exportId).execute();
  try {
    const out: Record<string, unknown[]> = {};
    for (const t of TABLES) {
      // every row this person owns or caused; columns are read whole so nothing is silently left out
      const rows = await db().selectFrom(t.table as "persons").selectAll().where(t.col as "id", "=", personId).execute();
      out[t.table] = rows.map((r) => { const { password_hash: _p, totp_secret_enc: _t, token_hash: _k, ...rest } = r as Record<string, unknown>; return rest; });
    }
    // the jobs the person acted on (posted, took, delivered, ticked…), as the job reads: the rows themselves stay the company's record
    const acted = await db().selectFrom("jobs").select(["jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.state", "jobs.posted_at", "jobs.accepted_at", "jobs.delivered_at", "jobs.confirmed_at"])
      .where("jobs.id", "in", db().selectFrom("events").select("subject_id").where("subject_type", "=", "job").where("actor_person_id", "=", personId)).execute();
    out.jobs_acted_on = acted.map((j) => ({ ...j, price: String(j.price) }));
    const body = Buffer.from(JSON.stringify({ exportedAt: new Date().toISOString(), personId, tables: out }, null, 2));
    const key = `exports/${personId}/${exportId}.json`;
    await storage().put(key, body, "application/json");
    const fileId = uuidv7();
    await db().insertInto("files").values({ id: fileId, owner_person_id: personId, kind: "export", mime: "application/json", bytes: body.length, sha256: sha256(body), storage_key: key, scan_result: "clean" }).execute();
    await db().updateTable("data_exports").set({ state: "done", file_id: fileId, done_at: new Date() }).where("id", "=", exportId).execute();
    // on the notifications page as well as by mail (26 N-25)
    await tx((t) => notify(t, { personId, category: "security", kind: "account.export_ready", title: "Your Pantara export is ready", body: "The file works for 7 days; download it from Settings or the mail.", href: "/settings#data",
      mail: { template: "export-ready", data: { href: `/f/${fileId}` } } }));
  } catch (e) {
    await db().updateTable("data_exports").set({ state: "failed", error: String(e).slice(0, 500) }).where("id", "=", exportId).execute();
    throw e;
  }
});

registerJob("accounts.delete", async (payload) => {
  const { requestId, personId } = payload as { requestId: string; personId: string };
  const r = await db().selectFrom("deletion_requests").select(["state"]).where("id", "=", requestId).executeTakeFirst();
  if (!r || r.state !== "scheduled") return;
  let sealedGone: string[] = []; // the identity documents' files, removed from disk once the rows are gone
  await tx(async (t) => {
    // read again a week on: somebody may have joined a company the person alone was on, or taken on work with it, since they asked
    const plan = await closingPlan(t, personId);
    const why = closingBlocked(plan);
    if (why) {
      await t.updateTable("deletion_requests").set({ state: "cancelled", done_at: new Date(), report: JSON.stringify({ stopped: why }) }).where("id", "=", requestId).execute();
      await t.updateTable("persons").set({ state: "active" }).where("id", "=", personId).where("state", "=", "deletion_requested").execute();
      await notify(t, { personId, category: "security", kind: "account.deletion_stopped", title: "Your Pantara account did not close", body: why, href: "/settings#data", mail: { template: "deletion-stopped", data: { why } } }); // 26 N-25
      return;
    }
    await t.updateTable("deletion_requests").set({ state: "running" }).where("id", "=", requestId).execute();
    await revokeAllSessions(t, personId, "account deleted");
    const closing = plan.closes.map((c) => c.id);
    if (closing.length) {
      // kept as a row, so confirmed work stays on its counterparties' records; it no longer lists, is found or acts (state 'closed').
      // The person's own seat on it stays too: a company never loses its last owner (memberships_keep_an_owner), and the person row
      // it points at is emptied below.
      await t.updateTable("companies").set({ state: "closed", state_reason: "Closed with its owner's account.", in_directory: false, updated_at: new Date() }).where("id", "in", closing).execute();
      await t.updateTable("sessions").set({ company_id: null }).where("company_id", "in", closing).execute();
      await t.updateTable("member_invites").set({ withdrawn_at: new Date() }).where("company_id", "in", closing).where("accepted_at", "is", null).where("withdrawn_at", "is", null).execute();
      await t.deleteFrom("social_links").where("company_id", "in", closing).execute();
      for (const id of closing) await passRunning(t, null, id, "closed"); // a room it ran passes to a live admin, or waits for an operator (27 S-6)
    }
    let seats = t.updateTable("memberships").set({ removed_at: new Date() }).where("person_id", "=", personId).where("removed_at", "is", null);
    if (closing.length) seats = seats.where("company_id", "not in", closing);
    await seats.execute();
    await t.deleteFrom("social_links").where("person_id", "=", personId).execute();
    await t.deleteFrom("notifications").where("person_id", "=", personId).execute();
    await t.deleteFrom("recovery_codes").where("person_id", "=", personId).execute();
    await t.deleteFrom("password_history").where("person_id", "=", personId).execute(); // 28 K-1
    await t.deleteFrom("email_codes").where("person_id", "=", personId).execute();
    await t.deleteFrom("login_links").where("person_id", "=", personId).execute(); // a provider must not open a closed account (design/07)
    await t.deleteFrom("social_cards").where("person_id", "=", personId).execute();
    // identity documents attached to checks (0048): rows and files both go; the check itself and its result stay, as the record's history
    const kyc = await t.selectFrom("files").select(["id", "storage_key"]).where("owner_person_id", "=", personId).where("kind", "=", "check_document").execute();
    if (kyc.length) await t.deleteFrom("files").where("id", "in", kyc.map((f) => f.id)).execute();
    sealedGone = kyc.map((f) => f.storage_key);
    const tomb = `deleted-${personId.slice(-12)}@deleted.invalid`;
    await t.updateTable("persons").set({ email: tomb, email_pending: null, name: null, headline: null, bio: null, password_hash: "deleted", totp_secret_enc: null, totp_enabled_at: null, state: "deleted", deleted_at: new Date() }).where("id", "=", personId).execute();
    await t.updateTable("deletion_requests").set({ state: "done", done_at: new Date(), report: JSON.stringify({
      kept: ["events", "confirmed work on company records", ...plan.closes.map((c) => `${c.name} (@${c.handle}), closed`)],
      removed: ["email", "name", "bio", "password", "2fa", "connected logins", "sessions", "notifications", "social links", "social card", "identity documents"],
      closed: closing, left: plan.leaves.map((c) => c.id),
    }) }).where("id", "=", requestId).execute();
  });
  for (const key of sealedGone) await storage().remove(key);
});

/** terms.announce — "be told when the terms change, and accept the new version" (SPEC §Terms; 26 N-7). Publishing a version is inserting its
 *  row; this finds a material version not yet announced, claims it, and tells every active person once, by mail too, with the link to accept. */
registerJob("terms.announce", async () => {
  await tx(async (t) => {
    const fresh = await t.updateTable("terms_versions").set({ announced_at: new Date() }).where("announced_at", "is", null).where("material", "=", true)
      .returning(["id", "kind", "version"]).execute();
    // a wording change (not material) needs no acceptance and is not announced; it is marked so it is never looked at again
    await t.updateTable("terms_versions").set({ announced_at: new Date() }).where("announced_at", "is", null).execute();
    if (!fresh.length) return;
    const people = await t.selectFrom("persons").select("id").where("state", "=", "active").where("verified_at", "is not", null).execute();
    const what = fresh.map((v) => `${v.kind === "terms" ? "the terms" : "the data policy"} (version ${v.version})`).join(" and ");
    for (const p of people) {
      await notify(t, { personId: p.id, category: "security", kind: "terms.changed", title: `Pantara changed ${what}`, body: "Read what changed and accept it; until you do, you can read everything but not act.", href: "/promises" });
    }
  });
});
