// Sign-in with a provider (design/07 §Sign-in with a provider): the claims read from the id token, the sealed hand-offs, and every act path.
import { describe, it, expect } from "vitest";
import { TOTP } from "otpauth";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { NO_PASSWORD, hasPassword } from "@/core/secret";
import { actorForToken } from "@/core/session";
import { identityFromClaims, MS_CONSUMER_TENANT, type ProviderIdentity } from "@/core/ports/login";
import { seal, unseal, sealIdentity, openIdentity } from "@/core/login-flow";
import { runOnce } from "@/core/jobs";
import { join } from "../acts/join";
import { signIn, signInSecond } from "../acts/sign-in";
import { signInWithProvider, connectLogin, disconnectLogin, type ProviderShows } from "../acts/login-links";
import { changePassword, enable2fa, confirm2fa } from "../acts/credentials";
import { requestDeletion } from "../acts/data";
import { resetPassword, requestReset } from "../acts/reset";
import { loginLinksOf, settingsFor } from "../queries";
import { loginSays } from "../login-words";
import "../jobs";
import { actorFor, makePerson, makeCompany, outbox, lastCodeFor } from "../../../../tests/setup/helpers";

const PW = "a-long-enough-password-1";
let ipN = 0;
const device = () => ({ ua: "Mozilla/5.0 (X11; Linux) Chrome/130", ip: `10.9.${Math.floor(ipN / 250)}.${(ipN++ % 250) + 1}`, country: "GB" });
const who = (over: Partial<ProviderIdentity> = {}): ProviderIdentity => {
  const n = uuidv7().slice(-10);
  return { provider: "google", subject: `sub-${n}`, email: `g${n}@example.test`, emailVerified: true, name: "Ada Okafor", ...over };
};
const handle = () => `pv${uuidv7().slice(-6)}`;
const now = Date.now();
const exp = Math.floor(now / 1000) + 600;

describe("identityFromClaims", () => {
  it("reads Google's subject, address and its own word that the address is checked", () => {
    // @spec design/07 §Sign-in with a provider
    const id = identityFromClaims("google", { iss: "https://accounts.google.com", aud: "cid", exp, sub: "123", email: "Ada@Example.test", email_verified: true, name: "Ada Okafor" }, "cid", now);
    expect(id).toEqual({ provider: "google", subject: "123", email: "ada@example.test", emailVerified: true, name: "Ada Okafor" });
    expect(identityFromClaims("google", { iss: "accounts.google.com", aud: ["x", "cid"], exp, sub: "1", email: "a@b.test", email_verified: false }, "cid", now).emailVerified).toBe(false);
  });
  it("refuses a token for another app, an expired one, one from another issuer, and one with no subject", () => {
    const base = { iss: "https://accounts.google.com", aud: "cid", exp, sub: "1" };
    expect(() => identityFromClaims("google", { ...base, aud: "other" }, "cid", now)).toThrow(/audience/);
    expect(() => identityFromClaims("google", { ...base, exp: Math.floor(now / 1000) - 3600 }, "cid", now)).toThrow(/expired/);
    expect(() => identityFromClaims("google", { ...base, iss: "https://evil.example" }, "cid", now)).toThrow(/issuer/);
    expect(() => identityFromClaims("google", { ...base, sub: "" }, "cid", now)).toThrow(/subject/);
    expect(() => identityFromClaims("linkedin", { ...base }, "cid", now)).toThrow(/issuer/);
  });
  it("trusts a Microsoft address only from a personal account or when Microsoft says the domain's owner checked it", () => {
    const tid = "11111111-2222-3333-4444-555555555555";
    const work = { iss: `https://login.microsoftonline.com/${tid}/v2.0`, tid, aud: "cid", exp, sub: "w1", email: "boss@bigco.test" };
    expect(identityFromClaims("microsoft", work, "cid", now).emailVerified).toBe(false); // a tenant admin can type any address
    expect(identityFromClaims("microsoft", { ...work, xms_edov: true }, "cid", now).emailVerified).toBe(true);
    const personal = { iss: `https://login.microsoftonline.com/${MS_CONSUMER_TENANT}/v2.0`, tid: MS_CONSUMER_TENANT, aud: "cid", exp, sub: "p1", preferred_username: "Me@Outlook.test" };
    expect(identityFromClaims("microsoft", personal, "cid", now)).toMatchObject({ email: "me@outlook.test", emailVerified: true });
    // the issuer must name the tenant the token says it is from, and a host pinned to one tenant takes no other
    expect(() => identityFromClaims("microsoft", { ...work, tid: MS_CONSUMER_TENANT }, "cid", now)).toThrow(/issuer/);
    expect(() => identityFromClaims("microsoft", work, "cid", now, "99999999-2222-3333-4444-555555555555")).toThrow(/tenant/);
  });
  it("reads LinkedIn's address check whether it comes as a boolean or a string, and drops an address that is not one", () => {
    const li = { iss: "https://www.linkedin.com/oauth", aud: "cid", exp, sub: "li1", email: "a@b.test", email_verified: "true", given_name: "Ada", family_name: "Okafor" };
    expect(identityFromClaims("linkedin", li, "cid", now)).toMatchObject({ emailVerified: true, name: "Ada Okafor" });
    expect(identityFromClaims("linkedin", { ...li, email: "not-an-address" }, "cid", now)).toMatchObject({ email: null, emailVerified: false });
  });
});

describe("sealed hand-offs", () => {
  it("open only as their own kind, before they run out, and not once a byte is changed", () => {
    const s = seal("flow", { a: 1 }, 1000, now);
    expect(unseal("flow", s, now)).toMatchObject({ a: 1 });
    expect(unseal("identity", s, now)).toBeNull();
    expect(unseal("flow", s, now + 2000)).toBeNull();
    const [iv, tag, body] = s.split(".");
    expect(unseal("flow", `${iv}.${tag}.${body!.slice(0, -2)}AA`, now)).toBeNull();
    expect(openIdentity("garbage")).toBeNull();
    expect(openIdentity(sealIdentity(who({ subject: "s1" }), now - 31 * 60_000))).toBeNull(); // thirty minutes
  });
});

describe("accounts.join through a provider", () => {
  it("makes an account with no password, the address already confirmed, the provider linked and the person signed in", async () => {
    // @spec §Account and access · 1 (signed in immediately); design/07 §Sign-in with a provider
    const id = who();
    const h = handle();
    const out = await join({ acceptTerms: true, email: "typed@example.test", via: sealIdentity(id), handle: h, companyName: `Co ${h}`, personName: "Ada Okafor", device: device(), to: "/market" }, { actor: null });
    expect(out).toMatchObject({ ok: true, href: "/market" });
    if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error("join failed");
    const p = await db().selectFrom("persons").select(["email", "password_hash", "verified_at"]).where("id", "=", out.shows.personId).executeTakeFirstOrThrow();
    expect(p.email).toBe(id.email); // the provider's address, not what the form said
    expect(p.password_hash).toBe(NO_PASSWORD); expect(p.verified_at).not.toBeNull();
    expect((await loginLinksOf(out.shows.personId)).map((l) => [l.provider, l.email])).toEqual([["google", id.email]]);
    expect((await outbox(id.email!)).map((m) => m.template)).not.toContain("verify-code");
    expect((await actorForToken(out.shows.sessionToken))?.verified).toBe(true);
    const ev = await db().selectFrom("events").select("name").where("subject_id", "=", out.shows.personId).execute();
    expect(ev.map((e) => e.name)).toEqual(expect.arrayContaining(["person.joined", "person.verified"]));
    expect((await settingsFor(out.shows.personId)).has_password).toBe(false);
  });
  it("sends the code when the provider has not confirmed the address", async () => {
    const id = who({ provider: "microsoft", emailVerified: false });
    const h = handle();
    const out = await join({ acceptTerms: true, email: id.email, via: sealIdentity(id), handle: h, companyName: `Co ${h}`, personName: "Ada", device: device() }, { actor: null });
    expect(out).toMatchObject({ ok: true, href: "/verify" });
    if (!out.ok || !out.shows || !("personId" in out.shows)) throw new Error("join failed");
    expect(await lastCodeFor(out.shows.personId, "verify")).toMatch(/^\d{6}$/);
    expect((await db().selectFrom("persons").select("verified_at").where("id", "=", out.shows.personId).executeTakeFirstOrThrow()).verified_at).toBeNull();
  });
  it("refuses a hand-off that ran out or was typed, a provider account already linked, and a plain join with no password", async () => {
    const h = handle();
    const base = { handle: h, companyName: `Co ${h}`, personName: "Ada", device: device() };
    expect(await join({ acceptTerms: true, ...base, email: "x@example.test", via: "expired" }, { actor: null })).toMatchObject({ ok: false, code: "bad-ticket" });
    expect(await join({ acceptTerms: true, ...base, email: "x@example.test" }, { actor: null })).toMatchObject({ ok: false, code: "input" });
    const id = who();
    expect((await join({ acceptTerms: true, ...base, email: id.email, via: sealIdentity(id) }, { actor: null })).ok).toBe(true);
    const again = await join({ acceptTerms: true, ...base, handle: handle(), email: "y@example.test", via: sealIdentity({ ...id, email: "other@example.test" }) }, { actor: null });
    expect(again).toMatchObject({ ok: false, code: "taken" });
  });
});

describe("accounts.signInWithProvider", () => {
  it("sends a provider account Pantara has not seen to Join, and writes nothing", async () => {
    const id = who();
    const out = await signInWithProvider({ identity: sealIdentity(id), device: device() }, { actor: null });
    expect(out).toMatchObject({ ok: true, shows: { needs: "join" } });
    expect(await db().selectFrom("persons").select("id").where("email", "=", id.email).executeTakeFirst()).toBeUndefined();
  });
  it("signs a linked account in and notes when", async () => {
    const id = who();
    const h = handle();
    await join({ acceptTerms: true, email: id.email, via: sealIdentity(id), handle: h, companyName: `Co ${h}`, personName: "Ada", device: device() }, { actor: null });
    // the address changed at the provider: the subject still names the account
    const out = await signInWithProvider({ identity: sealIdentity({ ...id, email: "changed@example.test" }), device: device(), to: "/work" }, { actor: null });
    expect(out).toMatchObject({ ok: true, href: "/work" });
    const s = (out as { shows: ProviderShows }).shows;
    if (!("sessionToken" in s)) throw new Error("no session");
    expect((await actorForToken(s.sessionToken))?.email).toBe(id.email);
    expect((await db().selectFrom("login_links").select("last_used_at").where("subject", "=", id.subject).executeTakeFirstOrThrow()).last_used_at).not.toBeNull();
  });
  it("links a confirmed account by an address the provider confirmed, and tells the owner", async () => {
    const p = await makePerson({ password: PW });
    const id = who({ email: p.email });
    const out = await signInWithProvider({ identity: sealIdentity(id), device: device() }, { actor: null });
    expect(out.ok).toBe(true);
    expect((await loginLinksOf(p.id)).map((l) => l.provider)).toEqual(["google"]);
    const n = await db().selectFrom("notifications").select(["kind", "category"]).where("person_id", "=", p.id).execute();
    expect(n).toContainEqual({ kind: "security.login_connected", category: "security" });
  });
  it("refuses to link on an address the provider has not confirmed, on an account never confirmed, and with no address at all", async () => {
    const p = await makePerson({ password: PW });
    expect(await signInWithProvider({ identity: sealIdentity(who({ email: p.email, emailVerified: false })), device: device() }, { actor: null })).toMatchObject({ ok: false, code: "unverified-email" });
    // someone may have started this account with another person's address; the reset code to that address decides (pre-account takeover)
    const q = await makePerson({ password: PW, verified: false });
    expect(await signInWithProvider({ identity: sealIdentity(who({ email: q.email })), device: device() }, { actor: null })).toMatchObject({ ok: false, code: "unconfirmed-account" });
    expect(await signInWithProvider({ identity: sealIdentity(who({ email: null, emailVerified: false })), device: device() }, { actor: null })).toMatchObject({ ok: false, code: "no-email" });
    expect(await loginLinksOf(p.id)).toEqual([]); expect(await loginLinksOf(q.id)).toEqual([]);
    expect(await signInWithProvider({ identity: "not-sealed-by-us-at-all", device: device() }, { actor: null })).toMatchObject({ ok: false, code: "bad-ticket" });
  });
  it("still asks for the second factor", async () => {
    // @spec §Settings · 2
    const p = await makePerson({ password: PW });
    const c = await makeCompany(p.id);
    const actor = await actorFor(p.id, c.id);
    const setup = await enable2fa({}, { actor });
    if (!setup.ok) throw new Error("setup failed");
    const totp = new TOTP({ secret: (setup.shows as { secret: string }).secret, digits: 6, period: 30 });
    expect((await confirm2fa({ code: totp.generate(), password: PW }, { actor })).ok).toBe(true);
    const out = await signInWithProvider({ identity: sealIdentity(who({ email: p.email })), device: device() }, { actor: null });
    expect(out).toMatchObject({ ok: true, href: "/enter/second", shows: { needs: "2fa" } });
    const ticket = ((out as { shows: { ticket: string } }).shows).ticket;
    const second = await signInSecond({ ticket, code: totp.generate(), device: device() }, { actor: null });
    expect(second.ok).toBe(true);
  });
});

describe("accounts.connectLogin / disconnectLogin", () => {
  it("connects a provider account to one's own, once, and never one that signs in to someone else", async () => {
    const a = await makePerson({ password: PW });
    const b = await makePerson({ password: PW });
    const actorA = await actorFor(a.id), actorB = await actorFor(b.id);
    const g = who({ email: "anything@else.test" }); // the provider's address need not be the account's
    expect(await connectLogin({ identity: sealIdentity(g) }, { actor: actorA })).toMatchObject({ ok: true });
    expect(await connectLogin({ identity: sealIdentity(g) }, { actor: actorA })).toMatchObject({ ok: true, says: "Google already signs you in." });
    expect(await connectLogin({ identity: sealIdentity(g) }, { actor: actorB })).toMatchObject({ ok: false, code: "taken" });
    expect(await connectLogin({ identity: sealIdentity(who()) }, { actor: actorA })).toMatchObject({ ok: false, code: "already" });
    expect(await connectLogin({ identity: sealIdentity(who({ provider: "linkedin" })) }, { actor: actorA })).toMatchObject({ ok: true });
    expect((await loginLinksOf(a.id)).map((l) => l.provider).sort()).toEqual(["google", "linkedin"]);
    expect(await connectLogin({ identity: sealIdentity(who()) }, { actor: null })).toMatchObject({ ok: false });
  });
  it("disconnects, but never the last way into an account with no password", async () => {
    const id = who();
    const h = handle();
    const j = await join({ acceptTerms: true, email: id.email, via: sealIdentity(id), handle: h, companyName: `Co ${h}`, personName: "Ada", device: device() }, { actor: null });
    if (!j.ok || !j.shows || !("sessionToken" in j.shows)) throw new Error("join failed");
    const actor = (await actorForToken(j.shows.sessionToken))!;
    expect(await disconnectLogin({ provider: "google" }, { actor })).toMatchObject({ ok: false, code: "last-way-in" });
    expect(await disconnectLogin({ provider: "microsoft" }, { actor })).toMatchObject({ ok: false, code: "not-connected" });
    expect((await connectLogin({ identity: sealIdentity(who({ provider: "microsoft" })) }, { actor })).ok).toBe(true);
    expect(await disconnectLogin({ provider: "google" }, { actor })).toMatchObject({ ok: true });
    const p = await makePerson({ password: PW });
    const pa = await actorFor(p.id);
    await connectLogin({ identity: sealIdentity(who()) }, { actor: pa });
    expect(await disconnectLogin({ provider: "google" }, { actor: pa })).toMatchObject({ ok: true }); // a password is still a way in
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", p.id).execute()).map((n) => n.kind)).toContain("security.login_disconnected");
  });
});

describe("an account with no password", () => {
  async function providerOnly() {
    const id = who();
    const h = handle();
    const j = await join({ acceptTerms: true, email: id.email, via: sealIdentity(id), handle: h, companyName: `Co ${h}`, personName: "Ada", device: device() }, { actor: null });
    if (!j.ok || !j.shows || !("sessionToken" in j.shows)) throw new Error("join failed");
    return { id, personId: j.shows.personId, actor: (await actorForToken(j.shows.sessionToken))! };
  }
  it("is never opened by a password, and says the same as a wrong one", async () => {
    const { id } = await providerOnly();
    for (const pw of ["", NO_PASSWORD, "none$provider", "anything-at-all-123"]) {
      const out = await signIn({ email: id.email, password: pw || "x", device: device() }, { actor: null });
      expect(out).toMatchObject({ ok: false, code: "no-match", says: "That address and password do not match." });
    }
  });
  it("is told to set a password first where an act asks for one, and can set one through the reset code", async () => {
    const { id, personId, actor } = await providerOnly();
    expect(await changePassword({ current: "whatever-it-is", next: "a-brand-new-password-9" }, { actor })).toMatchObject({ ok: false, code: "no-password" });
    expect(await enable2fa({}, { actor })).toMatchObject({ ok: false, code: "no-password" }); // before a code is scanned, not after
    expect(await requestDeletion({ password: "whatever", confirm: "delete my account" }, { actor })).toMatchObject({ ok: false, code: "no-password" });
    expect((await requestReset({ email: id.email }, { actor: null })).ok).toBe(true);
    expect((await resetPassword({ email: id.email, code: (await lastCodeFor(personId, "reset"))!, password: "a-brand-new-password-9" }, { actor: null })).ok).toBe(true);
    const p = await db().selectFrom("persons").select("password_hash").where("id", "=", personId).executeTakeFirstOrThrow();
    expect(hasPassword(p.password_hash)).toBe(true);
    expect((await signIn({ email: id.email, password: "a-brand-new-password-9", device: device() }, { actor: null })).ok).toBe(true);
    expect((await signInWithProvider({ identity: sealIdentity(id), device: device() }, { actor: null })).ok).toBe(true); // the provider still works too
  });
  it("closing the account removes its connected logins, so no provider opens it again", async () => {
    const { id, personId } = await providerOnly();
    const p = await db().selectFrom("persons").select("email").where("id", "=", personId).executeTakeFirstOrThrow();
    await requestReset({ email: p.email }, { actor: null });
    await resetPassword({ email: p.email, code: (await lastCodeFor(personId, "reset"))!, password: "a-brand-new-password-9" }, { actor: null });
    const s = await signIn({ email: p.email, password: "a-brand-new-password-9", device: device() }, { actor: null });
    if (!s.ok) throw new Error("sign-in failed");
    const actor = (await actorForToken((s.shows as { sessionToken: string }).sessionToken))!;
    expect((await requestDeletion({ password: "a-brand-new-password-9", confirm: "delete my account" }, { actor })).ok).toBe(true);
    await db().updateTable("jobs_queue").set({ run_at: new Date(Date.now() - 1000) }).where("kind", "=", "accounts.delete").execute();
    await runOnce(10_000, "test");
    expect(await loginLinksOf(personId)).toEqual([]);
    // the provider account is new to Pantara again
    expect(await signInWithProvider({ identity: sealIdentity(id), device: device() }, { actor: null })).toMatchObject({ ok: true, shows: { needs: "join" } });
  });
});

describe("loginSays", () => {
  it("has words for every code the acts and the callback can send back, and nothing for no code", () => {
    for (const code of ["connected", "cancelled", "expired", "bad-ticket", "failed", "off", "no-email", "unverified-email", "unconfirmed-account", "taken", "already", "rate-limited", "something-new"]) {
      expect(loginSays(code, "google")?.says).toMatch(/\.$/);
    }
    expect(loginSays(undefined, "google")).toBeNull();
    expect(loginSays("connected", "linkedin")?.says).toContain("LinkedIn");
  });
});

