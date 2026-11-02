// Rate limits under a burst, the retry-after they promise, and gates kept apart (review 24 L-16, L-17).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { within, peek } from "@/core/rate";
import { sha256 } from "@/core/secret";
import { resetPassword } from "@/modules/accounts/acts/reset";
import { makePerson } from "../setup/helpers";

describe("rate limits", () => {
  it("a burst cannot all take the last slots: the check and the insert are one step per gate and subject (L-16)", async () => {
    const who = `burst-${crypto.randomUUID()}`;
    const verdicts = await Promise.all(Array.from({ length: 12 }, () => within("reset.email", who)));
    expect(verdicts.filter((v) => v.ok).length).toBe(3);
    expect((await db().selectFrom("rate_attempts").select("at").where("subject_hash", "=", sha256(`reset.email:${who}`)).execute()).length).toBe(3);
  });

  it("retry-after names the moment a slot frees, not the oldest attempt plus the window (L-16)", async () => {
    const who = `after-${crypto.randomUUID()}`;
    const h = sha256(`reset.email:${who}`);
    // five attempts in the hour against a limit of three (bursts, record() misses): the third oldest must age out, 30 minutes from now
    await db().insertInto("rate_attempts").values([50, 40, 30, 20, 10].map((m) => ({ gate: "reset.email", subject_hash: h, at: new Date(Date.now() - m * 60_000) }))).execute();
    for (const v of [await peek("reset.email", who), await within("reset.email", who)]) {
      expect(v.ok).toBe(false);
      if (!v.ok) { expect(Math.round((v.after.getTime() - Date.now()) / 60_000)).toBe(30); expect(v.says).toMatch(/30 minutes/); }
    }
  });

  it("reports, appeals and tickets are separate budgets (L-17)", async () => {
    const who = crypto.randomUUID();
    for (let i = 0; i < 5; i++) expect((await within("reports", who)).ok).toBe(true);
    expect((await within("reports", who)).ok).toBe(false);
    expect((await within("appeals", who)).ok).toBe(true); // five reports never use up the appeal against one's own suspension
    expect((await within("support.ticket", who)).ok).toBe(true);
    expect((await within("seo.scan", who)).ok).toBe(true);
  });

  it("the sidebar search allows 120 a minute per person", async () => {
    const who = crypto.randomUUID();
    const verdicts = await Promise.all(Array.from({ length: 125 }, () => within("agent.search", who)));
    expect(verdicts.filter((v) => v.ok).length).toBe(120);
  });

  it("code.person is keyed on the person in a reset too, so a reset and a verify share one budget (L-17)", async () => {
    const p = await makePerson();
    await db().insertInto("rate_attempts").values(Array.from({ length: 20 }, () => ({ gate: "code.person", subject_hash: sha256(`code.person:${p.id}`) }))).execute();
    const email = (await db().selectFrom("persons").select("email").where("id", "=", p.id).executeTakeFirstOrThrow()).email;
    expect(await resetPassword({ email, code: "123456", password: "a long and rare passphrase 9" }, { actor: null })).toMatchObject({ ok: false, code: "rate-limited" });
  });
});
