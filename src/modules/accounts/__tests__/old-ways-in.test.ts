// What Kirill asked on the 2026-10-19 call (items 26, 27): "the old email still working, the old password still working" — after a change,
// neither opens the account; every other device is signed out; and the second factor works with a standard authenticator app
// (Google Authenticator and the like: SHA-1, six digits, thirty seconds).
import { describe, it, expect } from "vitest";
import { TOTP } from "otpauth";
import { uuidv7 } from "@/core/ids";
import { actorForToken } from "@/core/session";
import { join } from "../acts/join";
import { verifyEmail } from "../acts/verify";
import { signIn, signInSecond } from "../acts/sign-in";
import { changePassword, changeEmail, confirmEmailChange, enable2fa, confirm2fa } from "../acts/credentials";
import { lastCodeFor } from "../../../../tests/setup/helpers";

const PW = "a-long-enough-password-1";
let n = 0;
const device = () => ({ ua: "Mozilla/5.0 (X11; Linux) Chrome/130", ip: `10.27.${Math.floor(n / 250)}.${(n++ % 250) + 1}`, country: "GB" });

/** A confirmed member signed in on two devices: `here` (this one) and `there` (another phone or laptop). */
async function member() {
  const handle = `ow${uuidv7().slice(-6)}`; const email = `${handle}@example.test`;
  const out = await join({ acceptTerms: true, email, password: PW, handle, companyName: `Old Ways ${handle}`, personName: "Old Ways", device: device() }, { actor: null });
  if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error("join failed");
  const personId = out.shows.personId;
  await verifyEmail({ code: (await lastCodeFor(personId, "verify"))! }, { actor: (await actorForToken(out.shows.sessionToken))! });
  const there = await signIn({ email, password: PW, device: device() }, { actor: null });
  if (!there.ok || !there.shows || !("sessionToken" in there.shows)) throw new Error("second sign-in failed");
  return { email, personId, here: out.shows.sessionToken, there: there.shows.sessionToken };
}

describe("after an email change", () => {
  it("the old address no longer signs in, the new one does, and every other device is signed out", async () => {
    const m = await member();
    const actor = (await actorForToken(m.here))!;
    const next = `new-${uuidv7().slice(-8)}@example.test`;
    expect((await changeEmail({ email: next, password: PW }, { actor })).ok).toBe(true);
    expect(await signIn({ email: m.email, password: PW, device: device() }, { actor: null })).toMatchObject({ ok: true }); // nothing changes until the code
    const done = await confirmEmailChange({ code: (await lastCodeFor(m.personId, "change_email"))! }, { actor });
    expect(done).toMatchObject({ ok: true, says: expect.stringMatching(/other device is signed out/) });

    expect((await signIn({ email: m.email, password: PW, device: device() }, { actor: null })).ok).toBe(false); // the old address: no way in
    expect((await signIn({ email: next, password: PW, device: device() }, { actor: null })).ok).toBe(true);
    expect(await actorForToken(m.there)).toBeNull(); // the other device, signed in under the old address
    expect((await actorForToken(m.here))?.email).toBe(next); // this one carries on
  });
});

describe("after a password change", () => {
  it("the old password no longer signs in, the new one does, and every other device is signed out", async () => {
    const m = await member();
    const actor = (await actorForToken(m.here))!;
    const fresh = "a-different-long-password-2";
    expect((await changePassword({ current: PW, next: fresh }, { actor })).ok).toBe(true);
    expect((await signIn({ email: m.email, password: PW, device: device() }, { actor: null })).ok).toBe(false);
    expect((await signIn({ email: m.email, password: fresh, device: device() }, { actor: null })).ok).toBe(true);
    expect(await actorForToken(m.there)).toBeNull();
    expect(await actorForToken(m.here)).not.toBeNull();
  });
});

describe("the second factor with an authenticator app", () => {
  it("turns on with a code from a standard authenticator, then every sign-in asks for one and a wrong one is refused", async () => {
    const m = await member();
    const actor = (await actorForToken(m.here))!;
    const setup = await enable2fa({}, { actor });
    if (!setup.ok) throw new Error("setup failed");
    const { secret, qr } = setup.shows as { secret: string; qr: string };
    expect(qr).toMatch(/^<svg/); // the code to scan
    expect(secret).toMatch(/^[A-Z2-7]{16,}$/); // and the key to type in by hand, as an authenticator accepts it
    // an authenticator app's own defaults, set out in full: nothing about Pantara's codes is non-standard
    const app = new TOTP({ secret, algorithm: "SHA1", digits: 6, period: 30 });
    expect((await confirm2fa({ code: app.generate(), password: PW }, { actor })).ok).toBe(true);

    const first = await signIn({ email: m.email, password: PW, device: device() }, { actor: null });
    expect(first).toMatchObject({ ok: true, shows: { needs: "2fa" } });
    const ticket = (first as { shows: { ticket: string } }).shows.ticket;
    expect((await signInSecond({ ticket, code: "000000", device: device() }, { actor: null })).ok).toBe(false);
    expect((await signInSecond({ ticket, code: app.generate(), device: device() }, { actor: null })).ok).toBe(true);
  });
});
