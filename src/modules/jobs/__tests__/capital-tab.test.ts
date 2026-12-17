// The Capital tab (Pantara-Capital-Tab.pdf; client call 2026-11-07, 21:29 and 25:26): raises are read only by a company that passed the
// investor check, listed only in the tab (never on the market), ordered by checked investors' ratings, and rated only by an investor
// who opened the raise.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { look } from "../acts/look";
import { saveJob } from "../acts/saved";
import { rateRaise } from "../acts/rate-raise";
import { reportRaise } from "../acts/report-raise";
import { decideReport } from "@/modules/admin/acts/reports";
import { recomputeScore } from "@/modules/records/acts/score";
import "@/modules/records/events";
import { tx } from "@/core/db/client";
import { readsCapital, openRaises, raiseRatings, raiseTallies, marketCount } from "../market-queries";
import { market, jobByCode } from "../queries";
import { PRIVATE_SEGMENTS } from "@/core/public-routes";
import { actorFor, makeCompany, makePerson, passInvestorCheck, passRaiserCheck, shows } from "../../../../tests/setup/helpers";

async function fields() {
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 },
  ]).onConflict((oc) => oc.doNothing()).execute();
}
async function company(investor = false) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (investor) { await passInvestorCheck(co.id); await passRaiserCheck(co.id); }
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const raise = (title: string) => ({ title, description: "Seed round for the cafe.", fieldId: "CP", price: "5000000", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Round closed" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "members" });

describe("the Capital tab", () => {
  it("is locked until the company passes the investor check, and is a members' page", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    expect(await readsCapital(p.id, co.id)).toBe(false);
    await passInvestorCheck(co.id);
    expect(await readsCapital(p.id, co.id)).toBe(true);
    expect(PRIVATE_SEGMENTS).toContain("capital");
  });

  it("a raise is read only by checked investors and its own raiser, and is listed only in the tab", async () => {
    await fields();
    const raiser = await company(true); const investor = await company(true); const member = await company();
    const tag = `cap${Date.now().toString(36)}`;
    const r = shows(await post(raise(`${tag} round`), { actor: raiser.actor }));
    // a member without the check: not on the market, not by its code, not reachable by an act; the tab only counts it
    expect(await jobByCode(r.code, member.actor)).toBeFalsy();
    expect((await market({ q: tag }, member.actor)).rows).toHaveLength(0);
    expect(await saveJob({ jobId: r.jobId }, { actor: member.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await raiseRatings(r.jobId, member.actor)).toBeNull();
    expect(await openRaises()).toBeGreaterThanOrEqual(1);
    // a checked investor: by its code and in the tab's list, still never on the market
    expect(await jobByCode(r.code, investor.actor)).toBeTruthy();
    expect((await market({ q: tag }, investor.actor)).rows).toHaveLength(0);
    expect(await marketCount({ q: tag }, investor.actor)).toBe(0);
    expect((await market({ q: tag, capital: true }, investor.actor)).rows.map((j) => j.code)).toEqual([r.code]);
    // the raiser sees its own
    expect(await jobByCode(r.code, raiser.actor)).toBeTruthy();
    // a public raise is still never read signed out (audit 2026-11-10, bug 1)
    const pub = shows(await post({ ...raise(`${tag} public round`), visibility: "public" }, { actor: raiser.actor }));
    expect(await jobByCode(pub.code, null)).toBeFalsy();
    expect(await jobByCode(pub.code, raiser.actor)).toMatchObject({ visibility: "public" });
  });

  it("an investor who opened a raise rates it once, changing it replaces it; the raiser cannot; the tab orders by the ratings", async () => {
    await fields();
    const raiser = await company(true); const a = await company(true); const b = await company(true);
    const tag = `rate${Date.now().toString(36)}`;
    const first = shows(await post(raise(`${tag} first`), { actor: raiser.actor }));
    const second = shows(await post(raise(`${tag} second`), { actor: raiser.actor }));
    expect(await rateRaise({ jobId: first.jobId, verdict: "recommend", comment: "Clear numbers." }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-read" });
    await look({ jobId: first.jobId }, { actor: a.actor }); await look({ jobId: first.jobId }, { actor: b.actor });
    shows(await rateRaise({ jobId: first.jobId, verdict: "reject", comment: "Thin cap table." }, { actor: a.actor }));
    shows(await rateRaise({ jobId: first.jobId, verdict: "recommend", comment: "Cap table explained on a call." }, { actor: a.actor }));
    shows(await rateRaise({ jobId: first.jobId, verdict: "neutral", comment: "Early." }, { actor: b.actor }));
    expect(await rateRaise({ jobId: first.jobId, verdict: "recommend", comment: "Great." }, { actor: raiser.actor })).toMatchObject({ ok: false, code: "own-raise" });
    expect(await rateRaise({ jobId: first.jobId, verdict: "recommend", comment: "" }, { actor: b.actor })).toMatchObject({ ok: false });
    const seen = await raiseRatings(first.jobId, b.actor);
    expect(seen).toMatchObject({ recommend: 1, neutral: 1, reject: 0, looked: true, mine: { verdict: "neutral", comment: "Early." } });
    expect(seen!.comments.map((c) => c.comment).sort()).toEqual(["Cap table explained on a call.", "Early."]);
    expect(JSON.stringify(seen)).not.toContain(a.co.id); // no rater is named
    // the same three counts for the list's cards, by raise (2026-12-07); a raise nobody rated is simply absent
    const tallies = await raiseTallies([first.jobId, second.jobId]);
    expect(tallies.get(first.jobId)).toEqual({ recommend: 1, neutral: 1, reject: 0 });
    expect(tallies.has(second.jobId)).toBe(false);
    expect((await raiseTallies([])).size).toBe(0);
    // the newer raise would come first by date; the recommended one leads
    expect((await market({ q: tag, capital: true, sort: "rated" }, a.actor)).rows.map((j) => j.code)).toEqual([first.code, second.code]);
  });
});

describe("reports of a raise (Capital Tab \"Reviews and reports\")", () => {
  it("a checked investor reports a deceiving raise once; upheld, the raise is taken down and counts against the raiser's score", async () => {
    // @spec Pantara-Capital-Tab.pdf "Any investor can report a raise that is deceiving"
    await fields();
    const raiser = await company(true); const investor = await company(true); const member = await company();
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: raiser.co.id, kind: "entity", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    await tx((t) => recomputeScore(t, raiser.co.id, null));
    const before = (await db().selectFrom("companies").select("score").where("id", "=", raiser.co.id).executeTakeFirstOrThrow()).score;
    const r = shows(await post(raise(`deceit ${Date.now().toString(36)}`), { actor: raiser.actor }));
    const why = "The revenue figures contradict the attached accounts.";
    expect(await reportRaise({ jobId: r.jobId, reason: why }, { actor: member.actor })).toMatchObject({ ok: false, code: "not-found" }); // no investor check, no raise
    expect(await reportRaise({ jobId: r.jobId, reason: why }, { actor: raiser.actor })).toMatchObject({ ok: false, code: "own-raise" });
    const filed = await reportRaise({ jobId: r.jobId, reason: why }, { actor: investor.actor });
    expect(filed.ok).toBe(true);
    expect(await reportRaise({ jobId: r.jobId, reason: why }, { actor: investor.actor })).toMatchObject({ ok: false, code: "already-reported" });
    const reportId = (filed as { shows: { reportId: string } }).shows.reportId;
    expect(await db().selectFrom("reports").select(["kind", "subject_company_id"]).where("id", "=", reportId).executeTakeFirstOrThrow()).toEqual({ kind: "job", subject_company_id: raiser.co.id });

    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await decideReport({ reportId, decision: "upheld", reason: "The accounts do not match the pitch." }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("jobs").select("state").where("id", "=", r.jobId).executeTakeFirstOrThrow()).state).toBe("withdrawn");
    const after = (await db().selectFrom("companies").select("score").where("id", "=", raiser.co.id).executeTakeFirstOrThrow()).score;
    expect(Number(after)).toBe(Math.max(0, Number(before) - 10)); // a raise taken down: 10 off for a year (Checklist 70), in place of the report's 5
    expect(await db().selectFrom("notifications").select("title").where("company_id", "=", raiser.co.id).where("kind", "=", "report.upheld_against").execute()).toEqual([{ title: "A raise of yours was taken down" }]);
  });
});
