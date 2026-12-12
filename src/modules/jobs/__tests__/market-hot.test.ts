// The Market feed's "Hot right now" reading and the words its cards say (hamilton/uiexperiment): a job two other companies opened or
// saved in the last two days is hot, the poster's own look and an old one are not, and the list and the door's count agree; the card says
// how the job pays and, once nobody can take it, the word across its lock.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { market, jobLocksFor } from "../queries";
import { marketCount } from "../market-queries";
import { paysWords, vsTypical, LOCKED } from "../ui/market/words";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const day = 86400_000;
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { co, person: p, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string) => shows(await post({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 20 * day), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
const titles = async (params: Parameters<typeof market>[0], viewer: Parameters<typeof market>[1]) => (await market(params, viewer)).rows.map((r) => r.title).sort();

describe("Hot right now", () => {
  it("is a job two other companies opened or saved in the last two days; the poster's own look and an old look do not count", async () => {
    // @spec §The market · 1 (readings over the open jobs)
    await fields();
    const me = await company(), one = await company(), two = await company();
    const tag = `hot${Date.now()}`;
    const looked = await job(me.actor, `${tag} looked`), mixed = await job(me.actor, `${tag} mixed`), own = await job(me.actor, `${tag} own`), old = await job(me.actor, `${tag} old`);
    await db().insertInto("job_looks").values([
      { job_id: looked.jobId, company_id: one.co.id }, { job_id: looked.jobId, company_id: two.co.id }, // two companies today: hot
      { job_id: mixed.jobId, company_id: one.co.id }, // one look and one save: hot
      { job_id: own.jobId, company_id: me.co.id }, { job_id: own.jobId, company_id: one.co.id }, // the poster's own look is not a look
      { job_id: old.jobId, company_id: one.co.id, day: new Date(Date.now() - 5 * day) }, { job_id: old.jobId, company_id: two.co.id, day: new Date(Date.now() - 5 * day) }, // five days ago: cooled
    ]).execute();
    await db().insertInto("saved_jobs").values({ job_id: mixed.jobId, company_id: two.co.id, person_id: two.person.id }).execute();

    expect(await titles({ q: tag, hot: true }, one.actor)).toEqual([`${tag} looked`, `${tag} mixed`]);
    expect(await marketCount({ q: tag, hot: true }, one.actor)).toBe(2);
  });
});

describe("Locked for you", () => {
  it("locks an open job whose field needs a licence the member lacks, never their own job, and says what it needs", async () => {
    // @spec §A job · accept (a licensed field needs a confirmed licence)
    await db().insertInto("fields").values({ id: "SC", name: "Security & Audit", hue_solid: "#e5484d", hue_room: "#fde8e8", hue_deep: "#8f1d21", position: 2, requires_licence_kind: "audit-firm" }).onConflict((oc) => oc.doNothing()).execute();
    await fields();
    const poster = await company(), member = await company();
    const tag = `lock${Date.now()}`;
    const mk = async (fieldId: string, t: string) => shows(await post({ title: `${tag} ${t}`, description: "", fieldId, price: "1000", currency: "GBP", deadline: new Date(Date.now() + 20 * day), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    const audit = await mk("SC", "audit"), plain = await mk("PR", "plain");
    const rows = (await market({ q: tag }, member.actor)).rows;
    const locks = await jobLocksFor(member.actor, rows);
    expect(locks.get(audit.jobId)?.label).toBe("Needs the audit firm licence");
    expect(locks.has(plain.jobId)).toBe(false);
    expect((await jobLocksFor(poster.actor, rows)).size).toBe(0); // the poster's own jobs are never locked for them
    expect((await jobLocksFor(null, rows)).size).toBe(0); // a stranger is asked to join, not shown a lock
  });
});

describe("the card's words", () => {
  it("says when the money is held, what comes up front and that a project's step is its own milestone", () => {
    expect(paysWords({ hold: "on_accept", upfrontPct: 0 })).toBe("Held when taken");
    expect(paysWords({ hold: "on_post", upfrontPct: 30 })).toBe("Held from posting · 30% up front"); // not known to this reader: never "Prepaid" (tester 2026-12-12 #1)
    expect(paysWords({ hold: "on_post" }, false, true)).toBe("Prepaid, held from posting");
    expect(paysWords({ hold: "on_post" }, false, false)).toBe("Not paid in yet"); // never "prepaid" with no money behind it (live check 2026-12-11)
    expect(paysWords({ hold: "on_accept" }, false, false)).toBe("Held when taken");
    expect(paysWords({ hold: "none", upfrontPct: 30 })).toBe("Paid outside Pantara"); // nothing is held, so nothing comes up front through Pantara
    expect(paysWords({ hold: "on_accept", upfrontPct: 20 }, true)).toBe("Milestone payment · Held when taken · 20% up front");
    expect(paysWords(null)).toBe("Held when taken");
  });
  it("sets the price against the field's typical price in the same currency, and says nothing without one", () => {
    const t = { p50: 160000n, currency: "GBP", thin: false, n: 23 };
    expect(vsTypical(180000n, "GBP", t)?.text).toBe("£200 above typical");
    expect(vsTypical(130000n, "GBP", t)?.text).toBe("£300 below typical");
    expect(vsTypical(164000n, "GBP", t)?.text).toBe("Around typical"); // within 5%
    expect(vsTypical(180000n, "GBP", t)?.title).toBe("Typical £1,600, the middle of 23 settled jobs in this field");
    expect(vsTypical(180000n, "GBP", { ...t, thin: true })).toBeNull(); // under three settled jobs
    expect(vsTypical(180000n, "USDC", t)).toBeNull(); // never across currencies
    expect(vsTypical(180000n, "GBP", undefined)).toBeNull();
  });
  it("locks a job nobody can take any more with the word for where it stands", () => {
    expect(LOCKED.accepted).toBe("Taken");
    expect(LOCKED.paid).toBe("Paid");
    expect(LOCKED.open).toBeUndefined();
  });
});
