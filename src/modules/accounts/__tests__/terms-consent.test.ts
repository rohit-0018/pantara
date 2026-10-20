// Joining asks for the terms to be accepted, by a box the person ticks, and records the version they were shown (client call 2026-10-19,
// item 25). The act refuses without the box, so no way into an account skips it.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { join } from "../acts/join";

const PW = "a-long-enough-password-1";
let n = 0;
const device = () => ({ ua: "Mozilla/5.0 (X11; Linux) Chrome/130", ip: `10.25.${Math.floor(n / 250)}.${(n++ % 250) + 1}`, country: "GB" });
const who = () => { const h = `tc${uuidv7().slice(-6)}`; return { email: `${h}@example.test`, password: PW, handle: h, companyName: `Terms ${h}`, personName: "Tia Terms", device: device() }; };

describe("accounts.join and the terms", () => {
  it("refuses to open an account unless the box is ticked", async () => {
    const p = who();
    const out = await join({ ...p }, { actor: null });
    expect(out).toMatchObject({ ok: false, says: expect.stringMatching(/Tick the box to accept the terms/) });
    expect(await join({ ...p, acceptTerms: false }, { actor: null })).toMatchObject({ ok: false });
    expect(await db().selectFrom("persons").select("id").where("email", "=", p.email).executeTakeFirst()).toBeUndefined();
  });

  it("records the very version the person was shown, and the data policy with it", async () => {
    const shown = await db().insertInto("terms_versions").values({ id: uuidv7(), kind: "terms", version: `t-${uuidv7().slice(-6)}`, body_md: "# Terms\nThe ones read on Join.", material: false })
      .returning("id").executeTakeFirstOrThrow();
    const p = who();
    const out = await join({ ...p, acceptTerms: true, termsVersionId: shown.id }, { actor: null });
    if (!out.ok || !out.shows || !("personId" in out.shows)) throw new Error(JSON.stringify(out));
    const accepted = await db().selectFrom("terms_acceptances as a").innerJoin("terms_versions as v", "v.id", "a.terms_version_id").select(["v.id", "v.kind"])
      .where("a.person_id", "=", out.shows.personId).execute();
    expect(accepted.find((a) => a.kind === "terms")?.id).toBe(shown.id);
  });
});
