// Claims and vouches (Checklist 84-88; design/56): every line carries a mark; a confirmation needs a checkable link to change it; a
// recommendation needs a link, and a field holds three; asking, correcting and declining; the false-vouch penalty; the old vouches moved.
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { sql } from "kysely";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/" }));
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { emitEvent } from "@/core/events";
import "../events";
import "@/modules/records/events";
import { addClaim, removeClaim, checkClaim, proveClaim, reportClaim } from "../acts/claims";
import { confirmClaim, recommend, ask, answerAsk, takeCorrection, withdrawAsk, confirm, ignore, withdraw } from "../acts/vouch";
import { claimsOn, recommendationsOn, asksFor, asksBy, suggestionsFor, barredUntil, canRecommend } from "../queries";
import { RECOMMENDATIONS_PER_FIELD, MARK_WORDS } from "@/core/claims";
import { ClaimList } from "../ui/Claims";
import { computeScore } from "@/modules/records/score";
import { recomputeScore } from "@/modules/records/acts/score";
import { decideReport } from "@/modules/admin/acts/reports";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(checked = true) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  if (checked) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Co = Awaited<ReturnType<typeof company>>;
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
let n = 0;
/** A job `poster` posted and `holder` did, confirmed by both: a receipt between the two. */
async function receipt(poster: Co, holder: Co) {
  await fields();
  const id = uuidv7();
  await db().insertInto("jobs").values({ id, code: `J-V${(++n).toString().padStart(4, "0")}${id.slice(-4)}`, company_id: poster.co.id, holder_company_id: holder.co.id, field_id: "PR", title: "Work", price: 1000n, currency: "GBP", state: "confirmed", confirmed_at: new Date() }).execute();
  return id;
}
const line = async (who: Co, input: Record<string, unknown>) => shows(await addClaim({ kind: "work", ...input } as never, { actor: who.actor })).claimId as string;
const markOf = async (who: Co, claimId: string) => (await claimsOn(who.co.id, who.p.id)).find((c) => c.id === claimId)!;
const vouch = (id: string) => db().selectFrom("vouches").selectAll().where("id", "=", id).executeTakeFirstOrThrow();

describe("claims carry a mark (Checklist 85)", () => {
  it("a line arrives Said by them (grey, never scored); proven on Pantara by a job; checked officially by the register; the strongest mark shows with who gave it", async () => {
    // @spec Checklist 85 · 1-3
    const me = await company(); const client = await company();
    const id = await line(me, { line: "Built the payments rail for a client", importedFrom: "linkedin" });
    expect(await markOf(me, id)).toMatchObject({ mark: "said", markWords: MARK_WORDS.said, source: "imported", importedFrom: "linkedin" });
    const html = renderToStaticMarkup(createElement(ClaimList, { claims: await claimsOn(me.co.id, me.p.id) }));
    expect(html).toContain("Said by them");
    const j = await receipt(client, me);
    shows(await proveClaim({ claimId: id, jobId: j }, { actor: me.actor }));
    expect(await markOf(me, id)).toMatchObject({ mark: "proven" });
    // a licence is a register's to mark: a person can't confirm it, and the operator records the register entry
    const lic = await line(me, { on: "company", kind: "licence", line: "FCA authorised, 123456" });
    expect(await confirmClaim({ claimId: lic, howKnown: "I saw the certificate" }, { actor: client.actor })).toMatchObject({ ok: false, code: "register-only" });
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await checkClaim({ claimId: lic, found: true, by: "register", ref: "FCA register 123456" }, { actor: me.actor })).toMatchObject({ ok: false });
    shows(await checkClaim({ claimId: lic, found: true, by: "register", ref: "FCA register 123456" }, { actor: op }));
    const c = (await claimsOn(me.co.id, null)).find((x) => x.id === lic)!;
    expect(c).toMatchObject({ mark: "official" });
    expect(c.by).toContain("FCA register 123456");
    // the database holds the rule too: no vouch or email marks a register-only line
    await expect(db().updateTable("claims").set({ official_by: "work_email" }).where("id", "=", lic).execute()).rejects.toThrow();
  });

  it("a work email at the company the line names marks a current role checked officially", async () => {
    // @spec Checklist 85 · 1, 69 · 1
    const p = await makePerson({ email: "ana@acme-claims.com" }); const co = await makeCompany(p.id);
    const me = { p, co, actor: await actorFor(p.id, co.id, "owner") };
    const id = await line(me, { kind: "role", line: "Head of sales at Acme", orgName: "Acme", orgDomain: "acme-claims.com", fromYear: 2022 });
    expect(await markOf(me, id)).toMatchObject({ mark: "official" });
    const old = await line(me, { kind: "role", line: "Analyst at Acme", orgName: "Acme", orgDomain: "acme-claims.com", fromYear: 2015, toYear: 2018 });
    expect(await markOf(me, old)).toMatchObject({ mark: "said" }); // a work email proves where you are now, not where you were
  });

  it("an imported line comes with suggestions: people on Pantara who were at the same company in the same years", async () => {
    // @spec Checklist 85 · 4
    const me = await company(); const colleague = await company(); const later = await company();
    const id = await line(me, { kind: "role", line: "Engineer at Initech", orgName: "Initech", fromYear: 2018, toYear: 2021, importedFrom: "cv" });
    await line(colleague, { kind: "role", line: "Designer at Initech", orgName: "initech", fromYear: 2020, toYear: 2022 });
    await line(later, { kind: "role", line: "Designer at Initech", orgName: "Initech", fromYear: 2023 });
    expect((await suggestionsFor(id)).map((s) => s.personId)).toEqual([colleague.p.id]);
  });
});

describe("confirmations (Checklist 86 · 1)", () => {
  it("a receipt, the voucher checked at the claimed company, or both checked at the same company makes it count; otherwise \"a contact says\"", async () => {
    // @spec Checklist 86 · 1, 87 · 1
    const me = await company(); const client = await company(); const stranger = await company(); const acmeMate = await company(); const atAcme = await company();
    const id = await line(me, { kind: "role", line: "Engineer at Acme", orgName: "Acme", fromYear: 2018, toYear: 2021 });
    // no link: named, shown as a contact, the mark stays
    const s = shows(await confirmClaim({ claimId: id, howKnown: "We met at a conference" }, { actor: stranger.actor }));
    expect((await vouch(s.vouchId)).link).toBeNull();
    const after = await markOf(me, id);
    expect(after.mark).toBe("said");
    expect(after.contacts.map((c) => c.link)).toEqual([null]);
    expect(after.confirmations).toEqual([]);
    // a receipt between the two
    await receipt(client, me);
    const r = shows(await confirmClaim({ claimId: id, howKnown: "I was their client" }, { actor: client.actor }));
    expect((await vouch(r.vouchId)).link).toBe("receipt");
    expect(await markOf(me, id)).toMatchObject({ mark: "people" });
    // the voucher checked at the company the claim names: Acme is on Pantara and they are on it, identity checked
    const acme = await makeCompany(atAcme.p.id, { name: "Acme" });
    await db().updateTable("claims").set({ org_company_id: acme.id }).where("id", "=", id).execute();
    const a = shows(await confirmClaim({ claimId: id, howKnown: "I hired them at Acme" }, { actor: atAcme.actor }));
    expect((await vouch(a.vouchId)).link).toBe("at_company");
    // both checked at the same company (each with a line at a company checked officially)
    const shared = await line(me, { kind: "work", line: "Shipped the Globex migration" });
    for (const who of [me, acmeMate]) {
      const l = await line(who, { kind: "role", line: "Worked at Globex", orgName: "Globex" });
      await db().updateTable("claims").set({ official_by: "work_email", official_ref: "globex.com", official_at: new Date() }).where("id", "=", l).execute();
    }
    const m = shows(await confirmClaim({ claimId: shared, howKnown: "We sat together at Globex" }, { actor: acmeMate.actor }));
    expect((await vouch(m.vouchId)).link).toBe("same_company");
    // no limit on confirmations; one person confirms one line once
    expect(await confirmClaim({ claimId: id, howKnown: "Again" }, { actor: client.actor })).toMatchObject({ ok: false, code: "already" });
    // the voucher is always named
    const c = await markOf(me, id);
    expect([...c.confirmations, ...c.contacts].every((v) => !!v.name && !!v.companyName)).toBe(true);
    expect(c.by).toContain(c.confirmations[0]!.name);
  });

  it("a job confirmed later gives a contact's confirmation its link, and the line its mark", async () => {
    // @spec Checklist 86 · 1
    const me = await company(); const friend = await company();
    const id = await line(me, { line: "Ran the Acme launch" });
    const v = shows(await confirmClaim({ claimId: id, howKnown: "I watched it go out" }, { actor: friend.actor }));
    expect((await markOf(me, id)).mark).toBe("said");
    const j = await receipt(friend, me);
    await tx((t) => emitEvent(t, null, { name: "job.confirmed", subjectType: "job", subjectId: j, data: { posterCompanyId: friend.co.id, holderCompanyId: me.co.id } }));
    expect((await vouch(v.vouchId)).link).toBe("receipt");
    expect((await markOf(me, id)).mark).toBe("people");
    expect((await computeScore(db(), me.co.id)).components.people!.claims).toBe(1);
  });

  it("you can't vouch for yourself or your own company; the database refuses a self-vouch too", async () => {
    // @spec Checklist 87 · 4
    const me = await company();
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: colleague.id, company_id: me.co.id, role: "manager" }).execute();
    const other = await makeCompany(colleague.id);
    const id = await line(me, { line: "Built the Acme checkout" });
    expect(await confirmClaim({ claimId: id, howKnown: "It was me" }, { actor: me.actor })).toMatchObject({ ok: false, code: "self" });
    // from another company of theirs, while they are still on mine: own company
    expect(await confirmClaim({ claimId: id, howKnown: "I sit next to them" }, { actor: await actorFor(colleague.id, other.id, "owner") })).toMatchObject({ ok: false, code: "own-company" });
    const companyLine = await line(me, { on: "company", line: "We built the Acme checkout" });
    expect(await confirmClaim({ claimId: companyLine, howKnown: "We did" }, { actor: me.actor })).toMatchObject({ ok: false, code: "own-company" });
    expect(await recommend({ toCompanyId: me.co.id, fieldId: "PR", body: "We are very good at this." }, { actor: me.actor })).toMatchObject({ ok: false });
    await expect(db().insertInto("vouches").values({ id: uuidv7(), kind: "confirmation", claim_id: id, how_known: "It was me", from_company_id: other.id, to_company_id: me.co.id, to_person_id: me.p.id, offered_by_person_id: me.p.id, state: "confirmed" }).execute()).rejects.toThrow(/vouches_not_self/);
  });
});

describe("recommendations (Checklist 86 · 2)", () => {
  it("only with a confirmed link; three live a field; a new one replaces the oldest, which reads Replaced; no points", async () => {
    // @spec Checklist 86 · 2
    await fields();
    const me = await company();
    const fans = await Promise.all(Array.from({ length: RECOMMENDATIONS_PER_FIELD + 1 }, () => company()));
    const stranger = await company();
    expect(await recommend({ toCompanyId: me.co.id, fieldId: "PR", body: "Wonderful to work with, truly." }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "no-link" });
    expect(await canRecommend(stranger.p.id, stranger.co.id, me.co.id)).toBeNull();
    for (const f of fans) await receipt(f, me);
    expect(await canRecommend(fans[0]!.p.id, fans[0]!.co.id, me.co.id)).toBe("receipt");
    await tx((t) => recomputeScore(t, me.co.id, null));
    const before = (await computeScore(db(), me.co.id)).score;
    const ids: string[] = [];
    for (const f of fans) ids.push(shows(await recommend({ toCompanyId: me.co.id, fieldId: "PR", body: `Careful and quick, every time (${ids.length}).` }, { actor: f.actor })).vouchId);
    expect((await vouch(ids[0]!)).state).toBe("superseded");
    const live = await recommendationsOn(me.co.id);
    expect(live.map((r) => r.id).sort()).toEqual(ids.slice(1).sort());
    // recommending again replaces your own, not someone else's
    const again = shows(await recommend({ toCompanyId: me.co.id, fieldId: "PR", body: "Still the best I know at this." }, { actor: fans[1]!.actor }));
    expect((await vouch(ids[1]!)).state).toBe("superseded");
    expect((await vouch(ids[2]!)).state).toBe("confirmed");
    expect((await recommendationsOn(me.co.id)).map((r) => r.id)).toContain(again.vouchId);
    expect((await computeScore(db(), me.co.id)).score).toBe(before);
    // the receiving member may take one off their record
    shows(await withdraw({ vouchId: again.vouchId }, { actor: me.actor }));
    expect((await recommendationsOn(me.co.id)).map((r) => r.id)).not.toContain(again.vouchId);
  });
});

describe("asking (Checklist 87)", () => {
  it("pick a line and a person; it arrives filled in; confirm, correct, or decline, and a decline is private", async () => {
    // @spec Checklist 87 · 5-7
    const me = await company(); const a = await company(); const b = await company(); const c = await company();
    for (const x of [a, b, c]) await receipt(x, me);
    const id = await line(me, { kind: "role", line: "Head of sales at Acme", orgName: "Acme" });
    const askA = shows(await ask({ claimId: id, toPersonId: a.p.id, note: "From the Acme days" }, { actor: me.actor })).askId;
    expect(await ask({ claimId: id, toPersonId: a.p.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "already-asked" });
    expect(await ask({ claimId: id, toPersonId: me.p.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "self" });
    expect(await ask({ claimId: id, toPersonId: a.p.id }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect((await asksFor(a.p.id))[0]).toMatchObject({ id: askA, line: "Head of sales at Acme", note: "From the Acme days" });
    shows(await answerAsk({ askId: askA, answer: "confirm", howKnown: "I was their manager at Acme" }, { actor: a.actor }));
    expect((await markOf(me, id)).mark).toBe("people");
    // decline: the asker reads it as still waiting, and nobody is told
    const askB = shows(await ask({ claimId: id, toPersonId: b.p.id }, { actor: me.actor })).askId;
    const told = async () => (await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).length;
    const was = await told();
    shows(await answerAsk({ askId: askB, answer: "decline" }, { actor: b.actor }));
    expect(await told()).toBe(was);
    expect((await asksBy(me.p.id)).find((x) => x.id === askB)).toMatchObject({ state: "open", decided_at: null });
    expect(await asksFor(b.p.id)).toEqual([]);
    expect(await ask({ claimId: id, toPersonId: b.p.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "already-asked" });
    shows(await withdrawAsk({ askId: askB }, { actor: me.actor }));
    // correct: the asker takes the wording; the line changes and is confirmed with the voucher's name
    const askC = shows(await ask({ claimId: id, toPersonId: c.p.id }, { actor: me.actor })).askId;
    shows(await answerAsk({ askId: askC, answer: "correct", correction: "Sales lead at Acme", howKnown: "I worked beside them" }, { actor: c.actor }));
    expect((await asksBy(me.p.id)).find((x) => x.id === askC)).toMatchObject({ state: "corrected", correction: "Sales lead at Acme" });
    shows(await takeCorrection({ askId: askC }, { actor: me.actor }));
    const now = await markOf(me, id);
    expect(now.line).toBe("Sales lead at Acme");
    expect(now.confirmations.map((v) => v.companyName)).toEqual([(await db().selectFrom("companies").select("name").where("id", "=", c.co.id).executeTakeFirstOrThrow()).name]);
    // a's confirmation was of the old wording, so it came off
    expect((await db().selectFrom("vouches").select("state").where("claim_id", "=", id).where("offered_by_person_id", "=", a.p.id).executeTakeFirstOrThrow()).state).toBe("withdrawn");
  });
});

describe("the false-vouch penalty (Checklist 87 · 8, 70)", () => {
  it("an upheld report proves the line false: it comes off, each voucher loses what it gave and can't vouch for a year; an upheld appeal gives it back", async () => {
    // @spec Checklist 87 · 8, 70 · 6
    const me = await company(); const voucher = await company(); const contact = await company(); const reporter = await company();
    await receipt(voucher, me);
    await db().updateTable("companies").set({ score: 100 }).where("id", "=", voucher.co.id).execute();
    const id = await line(me, { line: "Led the Acme audit" });
    shows(await confirmClaim({ claimId: id, howKnown: "I commissioned it" }, { actor: voucher.actor }));
    shows(await confirmClaim({ claimId: id, howKnown: "I heard about it" }, { actor: contact.actor }));
    const before = (await computeScore(db(), voucher.co.id)).score;
    const rp = shows(await reportClaim({ claimId: id, reason: "There was no such audit; Acme says so." }, { actor: reporter.actor })).reportId;
    expect(await reportClaim({ claimId: id, reason: "It is my own line, but false." }, { actor: me.actor })).toMatchObject({ ok: false, code: "own" });
    const op = await actorFor((await makePerson({ operator: true })).id);
    shows(await decideReport({ reportId: rp, decision: "upheld", reason: "Acme confirms there was no audit." }, { actor: op }));
    expect((await db().selectFrom("claims").select("state").where("id", "=", id).executeTakeFirstOrThrow()).state).toBe("false");
    expect((await claimsOn(me.co.id, me.p.id)).map((c) => c.id)).not.toContain(id);
    const vs = await db().selectFrom("vouches").select(["offered_by_person_id", "points_lost", "proven_false_at"]).where("claim_id", "=", id).execute();
    expect(Number(vs.find((v) => v.offered_by_person_id === voucher.p.id)!.points_lost)).toBe(3);
    expect(Number(vs.find((v) => v.offered_by_person_id === contact.p.id)!.points_lost)).toBe(0); // a contact's word gave nothing
    const off = (await computeScore(db(), voucher.co.id)).components;
    expect(off.conduct).toMatchObject({ falseVouches: 1, falsePoints: 3 });
    expect((await computeScore(db(), voucher.co.id)).score).toBe(Math.max(0, before - 3));
    // barred for a year, both of them
    expect(await barredUntil(voucher.p.id)).not.toBeNull();
    expect(await barredUntil(contact.p.id)).not.toBeNull();
    const next = await line(me, { line: "Another line entirely" });
    expect(await confirmClaim({ claimId: next, howKnown: "I know it" }, { actor: voucher.actor })).toMatchObject({ ok: false, code: "barred" });
    // after the year it is over
    await db().updateTable("vouches").set({ proven_false_at: new Date(Date.now() - 400 * 86400_000) }).where("claim_id", "=", id).execute();
    expect(await barredUntil(voucher.p.id)).toBeNull();
    expect((await computeScore(db(), voucher.co.id)).components.conduct!.falsePoints).toBe(0);
  });
});

describe("the vouches already given (0165)", () => {
  it("with settled work between the two, a vouch becomes a recommendation; otherwise the fact it implied, confirmed by a contact; three a field stay live", async () => {
    // @spec Checklist 86 (migration)
    await fields();
    const me = await company(); const worked = await company(); const friend = await company(); const pending = await company();
    const more = await Promise.all(Array.from({ length: 3 }, () => company()));
    await receipt(worked, me);
    for (const m of more) await receipt(m, me);
    const old = (from: Co, state: string, at: Date) => ({ id: uuidv7(), from_company_id: from.co.id, to_company_id: me.co.id, field_id: "PR", year: 2024, offered_by_person_id: from.p.id, state, offered_at: at,
      ...(state === "confirmed" || state === "superseded" ? { confirmed_at: at, confirmed_by_person_id: me.p.id } : {}) });
    const rows = [old(worked, "superseded", new Date(Date.now() - 9e8)), old(friend, "confirmed", new Date(Date.now() - 8e8)), old(pending, "offered", new Date()),
      ...more.map((m, i) => old(m, "confirmed", new Date(Date.now() - 7e8 + i * 1e7)))];
    // as they were before 0165: kind defaults to recommendation, with no link
    await db().insertInto("vouches").values(rows).execute();
    const up = readFileSync("db/migrations/0165_trust_claims_vouches.up.sql", "utf8");
    const data = up.slice(up.indexOf("-- ── existing vouches"), up.indexOf("alter table vouches add constraint vouches_shape"));
    for (const [i, st] of data.split(/;\s*\n/).map((x) => x.replace(/^\s*--.*$/gm, "").trim()).filter(Boolean).entries()) {
      try { await sql.raw(st).execute(db()); } catch (e) { throw new Error(`statement ${i}: ${(e as Error).message}\n${st}`); }
    }
    const after = new Map((await db().selectFrom("vouches").selectAll().where("to_company_id", "=", me.co.id).execute()).map((v) => [v.from_company_id, v]));
    // the oldest of four recommendations in the field reads Replaced; the superseded one came back live as praise first
    expect(after.get(worked.co.id)).toMatchObject({ kind: "recommendation", link: "receipt", state: "superseded" });
    for (const m of more) expect(after.get(m.co.id)).toMatchObject({ kind: "recommendation", link: "receipt", state: "confirmed" });
    expect(after.get(friend.co.id)).toMatchObject({ kind: "confirmation", link: null, state: "confirmed" });
    const claim = await db().selectFrom("claims").selectAll().where("id", "=", after.get(friend.co.id)!.claim_id!).executeTakeFirstOrThrow();
    expect(claim).toMatchObject({ company_id: me.co.id, kind: "work", state: "live", source: "said" });
    expect(claim.line).toMatch(/^Worked with .+ in Protocol Engineering, 2024$/);
    // an offer still waiting is answered as before
    const p = after.get(pending.co.id)!;
    expect(p).toMatchObject({ kind: "confirmation", state: "offered" });
    shows(await confirm({ vouchId: p.id }, { actor: me.actor }));
    expect((await vouch(p.id)).state).toBe("confirmed");
    expect((await claimsOn(me.co.id, null)).find((c) => c.id === claim.id)!.mark).toBe("said");
    expect(await ignore({ vouchId: p.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-offered" });
  });

  it("a line taken off stops counting; the owner removes it", async () => {
    // @spec Checklist 85
    const me = await company(); const client = await company();
    await receipt(client, me);
    const id = await line(me, { line: "Ran the Acme rollout" });
    shows(await confirmClaim({ claimId: id, howKnown: "I paid for it" }, { actor: client.actor }));
    expect((await computeScore(db(), me.co.id)).components.people!.claims).toBe(1);
    expect(await removeClaim({ claimId: id }, { actor: client.actor })).toMatchObject({ ok: false });
    shows(await removeClaim({ claimId: id }, { actor: me.actor }));
    expect((await computeScore(db(), me.co.id)).components.people!.claims).toBe(0);
  });
});
