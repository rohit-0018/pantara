// connectors.connectX / disconnectX / postX / sendXDm: the person's own X, never the company's (client 2026-12-13). A post or a message goes
// out only by the member's press on its draft card; x_post and x_dm draw the card and never call these (tiers.ts: never).
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import type { Tx } from "@/core/db/client";
import { log } from "@/core/log";
import { encrypt, openSecret } from "@/core/secret";
import { seal, unseal } from "@/core/login-flow";
import { xAccess, markXReconnect, X_RECONNECT_SAYS } from "@/core/x-access";
import { xPort, xClient, XAuthLost, XRefused, X_SCOPES, type XGrant } from "@/core/ports/x";

const GRANT_MS = 10 * 60_000;
type Sealed = Omit<XGrant, "expiresAt"> & { expiresAt: number };
/** The callback hands the act X's answer sealed, so an act trusts nothing a form could type (connectGoogle's rule). */
export const sealXGrant = (g: XGrant) => seal("x-grant", { ...g, expiresAt: +g.expiresAt }, GRANT_MS);
const openGrant = (blob: string) => unseal<"x-grant", Sealed>("x-grant", blob);
const OFF = "X is not set up on Pantara yet.";
/** X's own limit for one post on a free account; a longer one is refused by X with its own words. */
export const X_POST_MAX = 280;
export const X_DM_MAX = 10_000;
export const XId = z.string().regex(/^\d{1,25}$/);
export const XHandle = z.string().trim().transform((s) => s.replace(/^@/, "")).pipe(z.string().regex(/^[A-Za-z0-9_]{1,15}$/, "An X username is up to 15 letters, digits or _."));

export const connectX = defineAct({
  name: "connectors.connectX",
  input: z.object({ grant: z.string().min(20).max(12_000) }),
  requires: "session",
  rate: { gate: "login.connect", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const g = openGrant(input.grant);
    if (!g) throw new Refused("That took too long. Connect X again.", "bad-ticket");
    const missing = X_SCOPES.filter((s) => !g.scopes.includes(s));
    if (missing.some((s) => s !== "dm.read" && s !== "dm.write")) throw new Refused("X did not give every permission asked for. Connect X again and allow all of them.", "scopes");
    const prior = await tx.selectFrom("x_connections").select(["id", "x_user_id", "refresh_enc"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    const row = { x_user_id: g.id, username: g.username.slice(0, 50), name: g.name.slice(0, 100), scopes: g.scopes.join(" ").slice(0, 2000), access_enc: encrypt(g.access),
      refresh_enc: g.refresh ? encrypt(g.refresh) : prior?.x_user_id === g.id ? prior.refresh_enc : null, expires_at: new Date(g.expiresAt), state: "live", updated_at: new Date() };
    if (prior) await tx.updateTable("x_connections").set(row).where("id", "=", prior.id).execute();
    else await tx.insertInto("x_connections").values({ id: uuidv7(), person_id: actor.personId, ...row }).execute();
    await emit({ name: "x.connected", subjectType: "person", subjectId: actor.personId, data: { again: !!prior } });
    return did(`X connected as @${g.username}.`, { href: "/studio" });
  },
});

export const disconnectX = defineAct({
  name: "connectors.disconnectX",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("x_connections").select(["id", "username", "access_enc", "refresh_enc"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!c) throw new Refused("X is not connected.", "not-connected");
    await tx.deleteFrom("x_connections").where("id", "=", c.id).execute();
    await emit({ name: "x.disconnected", subjectType: "person", subjectId: actor.personId });
    const token = openSecret(c.refresh_enc) ?? openSecret(c.access_enc);
    const port = xPort() ?? xClient(); // a grant made before the connector was hidden is revoked all the same
    if (token && port) void port.revoke(token).catch((e) => log.warn({ err: String(e) }, "x revoke failed")); // the row is gone either way
    return did(`X (@${c.username}) disconnected. Pantara no longer reads your X or posts for you.`);
  },
});

/** One draft is one post or one message: two presses at once wait on the person's row, and the second finds the first's event. */
async function once(t: Tx, personId: string, event: string, draftId: string) {
  await t.selectFrom("persons").select("id").where("id", "=", personId).forUpdate().executeTakeFirst();
  const spent = await t.selectFrom("events").select("id").where("name", "=", event).where("subject_id", "=", personId).where(sql<boolean>`data->>'draft' = ${draftId}`).executeTakeFirst();
  if (spent) throw new Refused(event === "x.posted" ? "This post went out already." : "This message was sent already.", "sent");
}

async function access(personId: string) {
  const a = await xAccess(personId);
  if (!a.ok) throw new Refused(a.why === "reconnect" ? X_RECONNECT_SAYS : a.why === "off" ? OFF : "Connect X first, from Settings → Connectors.", a.why === "reconnect" ? "reconnect" : "not-connected", { href: "/settings#connections" });
  return a;
}
async function onX<T>(personId: string, go: () => Promise<T>): Promise<T> {
  const since = new Date();
  try { return await go(); }
  catch (e) {
    if (e instanceof XAuthLost) { await markXReconnect(personId, since); throw new Refused(X_RECONNECT_SAYS, "reconnect", { href: "/settings#connections" }); }
    if (e instanceof XRefused) throw new Refused(`Not sent: X said "${e.message}".`, "refused");
    throw e;
  }
}

export const postX = defineAct({
  name: "connectors.postX",
  input: z.object({ draftId: z.string().uuid(), text: z.string().trim().min(1, "Write the post.").max(X_POST_MAX, `At most ${X_POST_MAX} characters in one post.`), replyTo: XId.optional() }),
  requires: "session",
  rate: { gate: "connectors.send", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = xPort();
    if (!port) throw new Refused(OFF, "off");
    await once(tx, actor.personId, "x.posted", input.draftId);
    const a = await access(actor.personId);
    await emit({ name: "x.posted", subjectType: "person", subjectId: actor.personId, data: { draft: input.draftId, chars: input.text.length, reply: !!input.replyTo } });
    const out = await onX(actor.personId, () => port.publish(a.token, input.text, input.replyTo));
    return did(input.replyTo ? "Your reply is on X." : "Posted on X.", { href: `https://x.com/${a.username}/status/${out.id}` });
  },
});

export const sendXDm = defineAct({
  name: "connectors.sendXDm",
  input: z.object({ draftId: z.string().uuid(), toId: XId, to: XHandle, text: z.string().trim().min(1, "Write the message.").max(X_DM_MAX, `At most ${X_DM_MAX} characters in one X message.`) }),
  requires: "session",
  rate: { gate: "connectors.send", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = xPort();
    if (!port) throw new Refused(OFF, "off");
    await once(tx, actor.personId, "x.dm_sent", input.draftId);
    const a = await access(actor.personId);
    if (input.toId === a.xUserId) throw new Refused("That is your own X account.", "self");
    await emit({ name: "x.dm_sent", subjectType: "person", subjectId: actor.personId, data: { draft: input.draftId, chars: input.text.length } });
    await onX(actor.personId, () => port.dm(a.token, input.toId, input.text));
    return did(`Sent to @${input.to} on X.`);
  },
});
