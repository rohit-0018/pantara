// Background jobs owned by accounts: the export file and the deletion run (SPEC §Account · U7).
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { queueMail } from "@/core/ports/mailer";
import { storage } from "@/core/ports/storage";
import { sha256 } from "@/core/secret";
import { revokeAllSessions } from "@/core/session";

const TABLES: { table: string; col: string }[] = [
  { table: "persons", col: "id" }, { table: "sessions", col: "person_id" }, { table: "terms_acceptances", col: "person_id" },
  { table: "consents", col: "person_id" }, { table: "social_links", col: "person_id" }, { table: "notifications", col: "person_id" },
  { table: "notification_prefs", col: "person_id" }, { table: "memberships", col: "person_id" }, { table: "events", col: "actor_person_id" },
  { table: "identity_checks", col: "person_id" }, { table: "messages", col: "person_id" }, { table: "posts", col: "person_id" }, { table: "support_tickets", col: "person_id" },
  { table: "price_views", col: "person_id" }, { table: "saved_jobs", col: "person_id" }, { table: "data_exports", col: "person_id" }, { table: "files", col: "owner_person_id" },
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
    const body = Buffer.from(JSON.stringify({ exportedAt: new Date().toISOString(), personId, tables: out }, null, 2));
    const key = `exports/${personId}/${exportId}.json`;
    await storage().put(key, body, "application/json");
    const fileId = uuidv7();
    await db().insertInto("files").values({ id: fileId, owner_person_id: personId, kind: "export", mime: "application/json", bytes: body.length, sha256: sha256(body), storage_key: key, scan_result: "clean" }).execute();
    await db().updateTable("data_exports").set({ state: "done", file_id: fileId, done_at: new Date() }).where("id", "=", exportId).execute();
    const p = await db().selectFrom("persons").select("email").where("id", "=", personId).executeTakeFirstOrThrow();
    await tx((t) => queueMail(t, { to: p.email, template: "export-ready", data: { href: `/f/${fileId}` } }));
  } catch (e) {
    await db().updateTable("data_exports").set({ state: "failed", error: String(e).slice(0, 500) }).where("id", "=", exportId).execute();
    throw e;
  }
});

registerJob("accounts.delete", async (payload) => {
  const { requestId, personId } = payload as { requestId: string; personId: string };
  const r = await db().selectFrom("deletion_requests").select(["state"]).where("id", "=", requestId).executeTakeFirst();
  if (!r || r.state !== "scheduled") return;
  await tx(async (t) => {
    await t.updateTable("deletion_requests").set({ state: "running" }).where("id", "=", requestId).execute();
    await revokeAllSessions(t, personId, "account deleted");
    await t.updateTable("memberships").set({ removed_at: new Date() }).where("person_id", "=", personId).where("removed_at", "is", null).execute();
    await t.deleteFrom("social_links").where("person_id", "=", personId).execute();
    await t.deleteFrom("notifications").where("person_id", "=", personId).execute();
    await t.deleteFrom("recovery_codes").where("person_id", "=", personId).execute();
    await t.deleteFrom("email_codes").where("person_id", "=", personId).execute();
    const tomb = `deleted-${personId.slice(-12)}@deleted.invalid`;
    await t.updateTable("persons").set({ email: tomb, email_pending: null, name: null, headline: null, bio: null, password_hash: "deleted", totp_secret_enc: null, totp_enabled_at: null, state: "deleted", deleted_at: new Date() }).where("id", "=", personId).execute();
    await t.updateTable("deletion_requests").set({ state: "done", done_at: new Date(), report: JSON.stringify({ kept: ["events", "confirmed work on company records"], removed: ["email", "name", "bio", "password", "2fa", "sessions", "notifications", "social links"] }) }).where("id", "=", requestId).execute();
  });
});
