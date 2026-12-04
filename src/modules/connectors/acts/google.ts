// connectors.connectGoogle / disconnectGoogle / sendMail: the person's own Google, never the company's (client chat 2026-12-02).
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { encrypt, openSecret } from "@/core/secret";
import { seal, unseal } from "@/core/login-flow";
import { googleAccess, markReconnect, RECONNECT_SAYS } from "@/core/google-access";
import { googlePort, GoogleAuthLost, GOOGLE_SCOPES, type GoogleGrant } from "@/core/ports/google";
import { MailDraft } from "../schema";

const GRANT_MS = 10 * 60_000;
type Sealed = Omit<GoogleGrant, "expiresAt"> & { expiresAt: number };
/** The callback hands the act Google's answer sealed, so an act trusts nothing a form could type (accounts.connectLogin's rule). */
export const sealGrant = (g: GoogleGrant) => seal("google-grant", { ...g, expiresAt: +g.expiresAt }, GRANT_MS);
const openGrant = (blob: string) => unseal<"google-grant", Sealed>("google-grant", blob);
const NEEDED = GOOGLE_SCOPES.filter((s) => s.includes("/gmail."));
const OFF = "Google is not set up on Pantara yet.";

export const connectGoogle = defineAct({
  name: "connectors.connectGoogle",
  input: z.object({ grant: z.string().min(20).max(12_000) }),
  requires: "session",
  rate: { gate: "login.connect", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const g = openGrant(input.grant);
    if (!g) throw new Refused("That took too long. Connect Google again.", "bad-ticket");
    // each box on Google's consent screen can be unticked; without both Gmail ones the tools fail one by one later
    if (!NEEDED.every((s) => g.scopes.includes(s))) throw new Refused("Google did not give every permission asked for. Connect again and leave the boxes ticked: reading your mail, and sending mail you confirm.", "scopes");
    const prior = await tx.selectFrom("google_connections").select(["id", "subject", "refresh_enc"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    const row = { subject: g.subject, email: g.email, scopes: g.scopes.join(" ").slice(0, 2000), access_enc: encrypt(g.access), refresh_enc: g.refresh ? encrypt(g.refresh) : prior?.subject === g.subject ? prior.refresh_enc : null, expires_at: new Date(g.expiresAt), state: "live", updated_at: new Date() };
    if (prior) await tx.updateTable("google_connections").set(row).where("id", "=", prior.id).execute();
    else await tx.insertInto("google_connections").values({ id: uuidv7(), person_id: actor.personId, ...row }).execute();
    await emit({ name: "google.connected", subjectType: "person", subjectId: actor.personId, data: { again: !!prior } });
    return did(`Google connected as ${g.email}.`, { href: "/studio" });
  },
});

export const disconnectGoogle = defineAct({
  name: "connectors.disconnectGoogle",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("google_connections").select(["id", "email", "access_enc", "refresh_enc"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!c) throw new Refused("Google is not connected.", "not-connected");
    await tx.deleteFrom("google_connections").where("id", "=", c.id).execute();
    await emit({ name: "google.disconnected", subjectType: "person", subjectId: actor.personId });
    const token = openSecret(c.refresh_enc) ?? openSecret(c.access_enc);
    const port = googlePort();
    if (token && port) void port.revoke(token).catch((e) => log.warn({ err: String(e) }, "google revoke failed")); // the row is gone either way
    return did(`Google (${c.email}) disconnected. Pantara no longer reads or sends your mail.`);
  },
});

/** RFC 2047 for a header that is not plain ASCII. */
const word = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`);
export function rawMail(from: string, m: MailDraft): string {
  const body = Buffer.from(m.body.replace(/\r?\n/g, "\r\n")).toString("base64").replace(/.{76}/g, "$&\r\n");
  return [`From: ${from}`, `To: ${m.to.join(", ")}`, `Subject: ${word(m.subject)}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", body].join("\r\n");
}

/** Only a member's press on the draft card reaches this; the agent's gmail_send draws the card and never calls it (tiers.ts: never). */
export const sendMail = defineAct({
  name: "connectors.sendMail",
  input: MailDraft.extend({ draftId: z.string().uuid() }),
  requires: "session",
  rate: { gate: "connectors.send", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = googlePort();
    if (!port) throw new Refused(OFF, "off");
    // the card comes back after a reload; one draft is one mail, two presses at once wait on the person's row
    await tx.selectFrom("persons").select("id").where("id", "=", actor.personId).forUpdate().executeTakeFirst();
    const spent = await tx.selectFrom("events").select("id").where("name", "=", "mail.sent").where("subject_id", "=", actor.personId).where(sql<boolean>`data->>'draft' = ${input.draftId}`).executeTakeFirst();
    if (spent) throw new Refused("This mail was sent already.", "sent");
    const a = await googleAccess(actor.personId);
    if (!a.ok) throw new Refused(a.why === "reconnect" ? RECONNECT_SAYS : a.why === "off" ? OFF : "Connect Google first, from the Studio or Settings.", a.why === "none" ? "not-connected" : a.why, { href: "/settings#connectors" });
    await emit({ name: "mail.sent", subjectType: "person", subjectId: actor.personId, data: { to: input.to.length, draft: input.draftId } });
    const since = new Date();
    try { await port.send(a.token, rawMail(a.email, input)); }
    catch (e) {
      if (e instanceof GoogleAuthLost) throw new Refused(RECONNECT_SAYS, "reconnect", { href: "/settings#connectors", afterRollback: () => markReconnect(actor.personId, since) });
      throw e;
    }
    return did(`Sent from ${a.email} to ${input.to.join(", ")}.`);
  },
});
