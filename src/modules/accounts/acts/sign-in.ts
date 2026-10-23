// accounts.signIn / signInSecond — SPEC §Account · 4 (same refusal either way), · 5 (rate-limited, told when), §Settings · 2 (2FA)
import "../mail";
import { z } from "zod";
import { TOTP } from "otpauth";
import { safePath } from "@/core/public-routes";
import { db } from "@/core/db/client";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { within, peek, record } from "@/core/rate";
import { dummyHash, verifyPassword, hasPassword, decrypt, hashCode, sha256 } from "@/core/secret";
import { openSession, type DeviceInfo } from "@/core/session";
import { notify } from "@/core/notify";
import { fmtDateTime, zoneLabel } from "@/core/when";
import { countryName } from "../mail";
import { uuidv7, token as mintToken } from "@/core/ids";
import { SignInInput, SignInSecondInput, RecoveryInput } from "../schema";

const REFUSAL = "That address and password do not match.";
export type SignInShows = { needs: "2fa"; ticket: string } | { sessionToken: string; personId: string };
const Device = z.object({ ua: z.string().max(1000), ip: z.string().nullable(), country: z.string().nullable() }).optional();

export async function finish(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], emit: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["emit"], personId: string, device: DeviceInfo, to: string | undefined) {
  // only a company that may act is signed in as; a suspended or closed one is left off the session, so the frame says why (verify G-D3)
  const membership = await tx.selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select("m.company_id").where("m.person_id", "=", personId).where("m.removed_at", "is", null).where("c.state", "in", ["active", "restricted"]).orderBy("m.created_at").executeTakeFirst();
  const { token, sessionId } = await openSession(tx, personId, membership?.company_id ?? null, device);
  const known = await tx.selectFrom("sessions").select("id").where("person_id", "=", personId).where("ua", "=", device.ua.slice(0, 300)).where("id", "<>", sessionId).executeTakeFirst();
  const ev = await emit({ name: "session.opened", subjectType: "session", subjectId: sessionId, data: { personId, device: device.ua.slice(0, 80), newDevice: !known } });
  if (!known) {
    // through the one notification path, so it also stands on the notifications page; the mail keeps its own words (gap P4-7)
    // the place by name and the time in the person's own zone and format (26 N-17, N-28)
    const p = await tx.selectFrom("persons").select(["timezone", "date_format"]).where("id", "=", personId).executeTakeFirst();
    const when = p ? `${fmtDateTime(new Date(), { timezone: p.timezone, dateFormat: p.date_format })} (${zoneLabel(p.timezone)})` : null;
    const where = `${device.ua ? describe(device.ua) : "a new device"}${device.country ? ` in ${countryName(device.country)}` : ""}`;
    await notify(tx, { personId, category: "security", kind: "security.new_device", title: "A new sign-in to Pantara", body: `From ${where}${when ? ` on ${when}` : ""}. If that was not you, end it here and change your password.`, href: "/settings#sessions", eventId: ev.id,
      mail: { template: "new-device", data: { device: device.ua ? describe(device.ua) : "a new device", country: device.country, when } } });
  }
  const href = safePath(to);
  return did<SignInShows>("Signed in.", { href, shows: { sessionToken: token, personId } });
}

/** The first factor is proved (a password or a linked provider): the second is asked for on /enter/second, against a five-minute ticket. */
export async function secondStep(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], personId: string) {
  const ticket = mintToken(24);
  const id = uuidv7();
  await tx.insertInto("email_codes").values({ id, person_id: personId, purpose: "signin_2fa", code_hash: hashCode(ticket, id), expires_at: new Date(Date.now() + 5 * 60_000) }).execute();
  return did<SignInShows>("Enter the six digits from your authenticator.", { href: "/enter/second", shows: { needs: "2fa", ticket: `${id}.${ticket}` } });
}

function describe(ua: string) {
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "an unknown system";
  return `a browser on ${os}`;
}

export const signIn = defineAct({
  name: "accounts.signIn",
  input: SignInInput.extend({ device: Device }),
  requires: "none",
  async run({ input, tx, emit }) {
    const device: DeviceInfo = input.device ?? { ua: "", ip: null, country: null };
    const byEmail = await peek("signin.email", input.email); // only failures count against an address: ten honest sign-ins must not lock it
    if (!byEmail.ok) throw new Refused(byEmail.says, "rate-limited");
    if (device.ip) { const byIp = await within("signin.ip", device.ip); if (!byIp.ok) throw new Refused(byIp.says, "rate-limited"); }

    const person = await tx.selectFrom("persons").select(["id", "password_hash", "state", "totp_enabled_at", "email"]).where("email", "=", input.email).executeTakeFirst();
    // an account with no password (joined through a provider, stopped, deleted) is compared against the dummy too, so the answer takes the
    // same time and cannot tell such an account from a wrong password
    const usable = !!person && hasPassword(person.password_hash);
    const ok = (await verifyPassword(input.password, usable ? person.password_hash : await dummyHash())) && usable;
    if (!person || !ok || person.state === "deleted") { await record("signin.email", input.email); throw new Refused(REFUSAL, "no-match"); }

    if (person.totp_enabled_at) return secondStep(tx, person.id);
    return finish(tx, emit, person.id, device, input.to);
  },
});

async function spendTicket(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], ticket: string): Promise<string> {
  const [id, raw] = ticket.split(".");
  if (!id || !raw) throw new Refused("That sign-in step expired. Start again from the sign-in page.", "bad-ticket");
  // no row lock here: a miss is counted after the transaction rolls back (countMiss), and a lock held past that would only add waiting
  const row = await tx.selectFrom("email_codes").selectAll().where("id", "=", id).where("purpose", "=", "signin_2fa").where("used_at", "is", null).executeTakeFirst();
  if (!row || new Date(row.expires_at) < new Date() || hashCode(raw, id) !== row.code_hash) throw new Refused("That sign-in step expired. Start again from the sign-in page.", "bad-ticket");
  if (row.attempts >= 5) throw new Refused("Too many tries. Start signing in again.", "too-many");
  return row.id;
}

/** A wrong code counts against the ticket after the act's transaction has rolled back: the refusal must not undo the miss, and a
 *  write through db() while the transaction still held its connection waited on itself when the pool had one (24 L-1). */
async function countMiss(ticketId: string) {
  await db().updateTable("email_codes").set({ attempts: sql`attempts + 1` }).where("id", "=", ticketId).execute();
}

export const signInSecond = defineAct({
  name: "accounts.signInSecond",
  input: SignInSecondInput.extend({ device: Device, to: z.string().max(500).optional() }),
  requires: "none",
  rate: { gate: "signin.second", subject: (i) => i.ticket.split(".")[0] ?? "none" },
  async run({ input, tx, emit }) {
    const ticketId = await spendTicket(tx, input.ticket);
    const row = await tx.selectFrom("email_codes").select(["person_id", "attempts"]).where("id", "=", ticketId).executeTakeFirstOrThrow();
    const person = await tx.selectFrom("persons").select(["id", "totp_secret_enc"]).where("id", "=", row.person_id).executeTakeFirstOrThrow();
    const secret = person.totp_secret_enc ? decrypt(person.totp_secret_enc) : null;
    const totp = secret ? new TOTP({ secret, digits: 6, period: 30 }) : null;
    const delta = totp ? totp.validate({ token: input.code, window: 1 }) : null;
    if (delta === null) {
      throw new Refused("That code is not right.", "wrong-code", { afterRollback: () => countMiss(ticketId) });
    }
    const spent = await tx.updateTable("email_codes").set({ used_at: new Date() }).where("id", "=", ticketId).where("used_at", "is", null).executeTakeFirst();
    if (!Number(spent.numUpdatedRows)) throw new Refused("That sign-in step was already used. Start again from the sign-in page.", "bad-ticket"); // one ticket opens one session
    return finish(tx, emit, person.id, input.device ?? { ua: "", ip: null, country: null }, input.to);
  },
});

export const signInWithRecovery = defineAct({
  name: "accounts.signInWithRecovery",
  rate: { gate: "signin.second", subject: (i) => i.ticket.split(".")[0] ?? "none" },
  input: RecoveryInput.extend({ device: Device, to: z.string().max(500).optional() }),
  requires: "none",
  async run({ input, tx, emit }) {
    const ticketId = await spendTicket(tx, input.ticket);
    const row = await tx.selectFrom("email_codes").select(["person_id", "attempts"]).where("id", "=", ticketId).executeTakeFirstOrThrow();
    const hash = sha256(input.recoveryCode.replace(/[\s-]/g, "").toLowerCase());
    const rc = await tx.selectFrom("recovery_codes").selectAll().where("person_id", "=", row.person_id).where("code_hash", "=", hash).where("used_at", "is", null).executeTakeFirst();
    if (!rc) {
      throw new Refused("That recovery code is not right or was already used.", "wrong-code", { afterRollback: () => countMiss(ticketId) });
    }
    await tx.updateTable("recovery_codes").set({ used_at: new Date() }).where("person_id", "=", row.person_id).where("code_hash", "=", hash).execute();
    const spent = await tx.updateTable("email_codes").set({ used_at: new Date() }).where("id", "=", ticketId).where("used_at", "is", null).executeTakeFirst();
    if (!Number(spent.numUpdatedRows)) throw new Refused("That sign-in step was already used. Start again from the sign-in page.", "bad-ticket"); // one ticket opens one session
    const used = await emit({ name: "recovery_code.used", subjectType: "person", subjectId: row.person_id });
    // the strongest sign of a takeover: always told, with how many codes are left (26 N-5)
    const left = Number((await tx.selectFrom("recovery_codes").select((eb) => eb.fn.countAll<number>().as("n")).where("person_id", "=", row.person_id).where("used_at", "is", null).executeTakeFirst())?.n ?? 0);
    await notify(tx, { personId: row.person_id, category: "security", kind: "security.recovery_used", title: `A recovery code was used to sign in to Pantara (${left} left)`, body: "If that was you, make new codes when you are low. If not, reset your password at /forgot and reach support from Help right away.", href: "/settings#security", eventId: used.id });
    return finish(tx, emit, row.person_id, input.device ?? { ua: "", ip: null, country: null }, input.to);
  },
});
