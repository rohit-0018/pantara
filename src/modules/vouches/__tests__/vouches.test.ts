import { describe, it, expect, vi } from "vitest";
import { fmtDate } from "@/core/when";
import { db } from "@/core/db/client";
import "../events";
import "@/modules/records/events";
import { offer, confirm, ignore, withdraw } from "../acts/vouch";
import { vouchesOn, vouchesBy, pairVouch, vouchBetween } from "../queries";
import { MONTHLY_CEILING, REOFFER_DAYS, OfferInput, VOUCH_YEARS } from "../schema";
import { OfferVouch } from "../ui/OfferVouch";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/" }));
import { requestsSentBy, requestsFor } from "@/modules/messages/queries";
import { stateWord } from "@/ui/labels";
import { computeScore } from "@/modules/records/score";
import { recordFor } from "@/modules/records/queries";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm as confirmJob } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, rerunMigration, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }

describe("vouches", () => {
  it("offer → one request, invisible everywhere; confirm shows it on the record; ignore tells nobody; withdraw removes it", async () => {
    // @spec §Vouches · 1–6, 9, U1, U3
    await fields();
    const a = await company(); const b = await company(); const c = await company();
    expect(await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor })).toMatchObject({ ok: false, code: "self" });
    const v = shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    expect(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2025 }, { actor: a.actor })).toMatchObject({ ok: false, code: "already" });
    expect(await vouchesOn(b.co.id)).toEqual([]);
    expect((await recordFor(b.co.handle, null))!.vouches).toEqual([]);
    expect((await db().selectFrom("requests").selectAll().where("to_company_id", "=", b.co.id).execute())).toMatchObject([{ kind: "vouch", state: "open", subject_id: v.vouchId }]);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).execute()).map((n) => n.kind)).toContain("vouch.offered");
    expect(await confirm({ vouchId: v.vouchId }, { actor: c.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect((await confirm({ vouchId: v.vouchId }, { actor: b.actor })).ok).toBe(true);
    expect((await vouchesOn(b.co.id)).map((x) => x.from_handle)).toEqual([a.co.handle]);
    expect((await recordFor(b.co.handle, null))!.vouches.length).toBe(1);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", a.p.id).execute()).map((n) => n.kind)).toContain("vouch.confirmed");
    expect((await withdraw({ vouchId: v.vouchId }, { actor: a.actor })).ok).toBe(true);
    expect(await vouchesOn(b.co.id)).toEqual([]);

    const w = shows(await offer({ toCompanyId: c.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    expect((await ignore({ vouchId: w.vouchId }, { actor: c.actor })).ok).toBe(true);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", a.p.id).execute()).map((n) => n.kind)).not.toContain("vouch.ignored");
    expect((await vouchesBy(a.co.id)).map((x) => [x.id, x.state])).toEqual([[w.vouchId, "offered"]]); // to the offerer an ignored offer looks exactly as before
    expect((await db().selectFrom("requests").select("state").where("subject_id", "=", w.vouchId).executeTakeFirst())?.state).toBe("declined");
  });

  it("an ignored offer still blocks a second one with the waiting words, and no second request or email reaches the recipient", async () => {
    // @spec §Vouches · 4, 7, U4
    await fields();
    const a = await company(); const c = await company();
    const w = shows(await offer({ toCompanyId: c.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    const waiting = await offer({ toCompanyId: c.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor });
    expect((await ignore({ vouchId: w.vouchId }, { actor: c.actor })).ok).toBe(true);
    const again = await offer({ toCompanyId: c.co.id, fieldId: "PR", year: 2025 }, { actor: a.actor });
    expect(again).toMatchObject({ ok: false, code: "already" });
    expect(again.says).toBe(waiting.says); // the same sentence as before the ignore: nothing gives it away
    expect((await db().selectFrom("requests").select("id").where("to_company_id", "=", c.co.id).execute()).length).toBe(1);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", c.p.id).where("kind", "=", "vouch.offered").execute()).length).toBe(1);
    // the offerer's sent requests still say it waits on them (QA W3-2)
    expect((await requestsSentBy(a.co.id)).map((r) => [r.kind, r.state])).toEqual([["vouch", "open"]]);
    // withdrawing the ignored offer works like withdrawing an open one
    expect((await withdraw({ vouchId: w.vouchId }, { actor: a.actor })).ok).toBe(true);
    expect(await vouchesBy(a.co.id)).toEqual([]);
    expect((await requestsSentBy(a.co.id)).map((r) => r.state)).toEqual(["withdrawn"]);
  });

  it("0058 ends the request of an offer ignored and then withdrawn before the fix (QA W3-2)", async () => {
    // @spec §Vouches · 4
    await fields();
    const a = await company(); const c = await company();
    const w = shows(await offer({ toCompanyId: c.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    expect((await ignore({ vouchId: w.vouchId }, { actor: c.actor })).ok).toBe(true);
    await db().updateTable("vouches").set({ state: "withdrawn", ended_at: new Date() }).where("id", "=", w.vouchId).execute(); // the old withdraw left the request declined
    expect((await requestsSentBy(a.co.id)).map((r) => r.state)).toEqual(["open"]);
    await rerunMigration("0058_week3_recounts");
    expect((await requestsSentBy(a.co.id)).map((r) => r.state)).toEqual(["expired"]);
  });

  it("offer → withdraw → offer again rests 30 days, so the recipient is not asked again and again", async () => {
    // @spec §Vouches · 7
    await fields();
    const a = await company(); const b = await company();
    const v = shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    expect((await withdraw({ vouchId: v.vouchId }, { actor: a.actor })).ok).toBe(true);
    const resting = await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor });
    expect(resting).toMatchObject({ ok: false, code: "resting" });
    const opens = (await db().selectFrom("vouches").select("ended_at").where("id", "=", v.vouchId).executeTakeFirstOrThrow()).ended_at!.getTime() + REOFFER_DAYS * 86400_000;
    if (!resting.ok) expect(resting.says).toContain(fmtDate(new Date(opens), a.actor.settings)); // the member's own date format and timezone (26 Q-35)
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).where("kind", "=", "vouch.offered").execute()).length).toBe(1);
    await db().updateTable("vouches").set({ ended_at: new Date(Date.now() - 31 * 86400_000) }).where("id", "=", v.vouchId).execute();
    expect((await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor })).ok).toBe(true);
  });

  it("ceiling per month; the database refuses a confirmer from the wrong side; a real job supersedes; the score never reads vouches", async () => {
    // @spec §Vouches · 7, 8, U2, U4, U5, U6
    await fields();
    const a = await company();
    const targets = await Promise.all(Array.from({ length: MONTHLY_CEILING + 1 }, () => company()));
    for (const t of targets.slice(0, MONTHLY_CEILING)) expect((await offer({ toCompanyId: t.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor })).ok).toBe(true);
    expect(await offer({ toCompanyId: targets[MONTHLY_CEILING]!.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor })).toMatchObject({ ok: false, code: "ceiling" });
    const v = (await db().selectFrom("vouches").select("id").where("from_company_id", "=", a.co.id).where("to_company_id", "=", targets[0]!.co.id).executeTakeFirstOrThrow()).id;
    await expect(db().updateTable("vouches").set({ state: "confirmed", confirmed_at: new Date(), confirmed_by_person_id: a.p.id }).where("id", "=", v).execute()).rejects.toThrow(/receiving company/);
    await confirm({ vouchId: v }, { actor: targets[0]!.actor });
    const before = await computeScore(db(), targets[0]!.co.id);
    expect((await pairVouch(a.co.id, targets[0]!.co.id)).map((x) => x.state)).toEqual(["confirmed"]);
    const j = shows(await post({ title: "Real work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    await accept({ jobId: j.jobId }, { actor: targets[0]!.actor }); await deliver({ jobId: j.jobId }, { actor: targets[0]!.actor });
    await confirmJob({ jobId: j.jobId }, { actor: targets[0]!.actor }); await confirmJob({ jobId: j.jobId }, { actor: a.actor });
    expect((await pairVouch(a.co.id, targets[0]!.co.id)).map((x) => x.state)).toEqual(["superseded"]);
    expect(await vouchesOn(targets[0]!.co.id)).toEqual([]);
    const after = await computeScore(db(), targets[0]!.co.id);
    expect(after.score - before.score).toBe(after.components.delivery.points - before.components.delivery.points); // the only thing that moved was a confirmed job, never the vouch
  });

  it("one vouch per pair in either direction; the confirming side may withdraw it too; the database holds the unordered pair", async () => {
    // @spec §Vouches L126, L136 (gaps P1-5, P1-6)
    await fields();
    const a = await company(); const b = await company();
    const v = shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    expect(await withdraw({ vouchId: v.vouchId }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-yours" }); // an open offer is only the offerer's to withdraw
    expect((await confirm({ vouchId: v.vouchId }, { actor: b.actor })).ok).toBe(true);
    const back = await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2025 }, { actor: b.actor });
    expect(back).toMatchObject({ ok: false, code: "already-pair" });
    expect(back.says).toContain("already vouch for each other");
    expect((await pairVouch(a.co.id, b.co.id)).length).toBe(1);
    // the index is on least/greatest, so a reverse row cannot be written even past the act
    await expect(db().insertInto("vouches").values({ id: crypto.randomUUID(), from_company_id: b.co.id, to_company_id: a.co.id, field_id: "PR", year: 2026, offered_by_person_id: b.p.id }).execute()).rejects.toThrow(/vouches_pair_live_idx/);
    // the receiving company takes its statement back: gone from both records
    expect((await withdraw({ vouchId: v.vouchId }, { actor: b.actor })).ok).toBe(true);
    expect(await vouchesOn(b.co.id)).toEqual([]);
    expect(await vouchesBy(a.co.id)).toEqual([]);
    // with nothing live, the other direction is free
    expect((await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2026 }, { actor: b.actor })).ok).toBe(true);
  });

  it("a withdrawn offer still counts in the month, and the refusal says how many were offered (QA VCH-09)", async () => {
    await fields();
    const a = await company();
    const targets = await Promise.all(Array.from({ length: MONTHLY_CEILING }, () => company()));
    const first = await offer({ toCompanyId: targets[0]!.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor });
    expect((await withdraw({ vouchId: shows<{ vouchId: string }>(first).vouchId }, { actor: a.actor })).ok).toBe(true);
    for (const t of targets.slice(1)) expect((await offer({ toCompanyId: t.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor })).ok).toBe(true);
    const sixth = await offer({ toCompanyId: (await company()).co.id, fieldId: "PR", year: 2026 }, { actor: a.actor });
    expect(sixth).toMatchObject({ ok: false, code: "ceiling" });
    expect((sixth as { says: string }).says).toMatch(new RegExp(`has offered ${MONTHLY_CEILING} since the 1st \\(a withdrawn offer still counts\\)`));
  });

  it("offers to different companies at once cannot pass the monthly ceiling together", async () => {
    // @spec §Vouches L127, L136 (gap P1-7)
    await fields();
    const a = await company();
    const targets = await Promise.all(Array.from({ length: MONTHLY_CEILING + 3 }, () => company()));
    for (const t of targets.slice(0, MONTHLY_CEILING - 1)) expect((await offer({ toCompanyId: t.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor })).ok).toBe(true);
    const race = await Promise.all(targets.slice(MONTHLY_CEILING - 1).map((t) => offer({ toCompanyId: t.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor })));
    expect(race.filter((r) => r.ok).length).toBe(1);
    expect(race.filter((r) => !r.ok).map((r) => (r as { code: string }).code)).toEqual(["ceiling", "ceiling", "ceiling"]);
    expect((await db().selectFrom("vouches").select("id").where("from_company_id", "=", a.co.id).execute()).length).toBe(MONTHLY_CEILING);
  });
});

describe("a vouch seen from the other company's record (26 C-18)", () => {
  it("says who vouches for whom, either way round, instead of offering a second; the network lists the other company once", async () => {
    await fields();
    const a = await company(); const b = await company();
    expect(await vouchBetween(a.co.id, b.co.id)).toBeNull();
    const v = shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    expect(await vouchBetween(a.co.id, b.co.id)).toEqual({ id: v.vouchId, mine: true, state: "offered" });
    expect(await vouchBetween(b.co.id, a.co.id)).toEqual({ id: v.vouchId, mine: false, state: "offered" });
    shows(await confirm({ vouchId: v.vouchId }, { actor: b.actor }));
    expect(await vouchBetween(b.co.id, a.co.id)).toMatchObject({ mine: false, state: "confirmed" });
    // a vouched company that reach also finds two steps out over jobs is drawn once on the map
    const { layoutMap } = await import("@/modules/network/network-queries");
    const me = { id: a.co.id, handle: "a", name: "A" };
    const m = layoutMap(me, [{ id: "x", handle: "x", name: "X", kind: "solid", fields: [], jobs: 1 }, { id: b.co.id, handle: "b", name: "B", kind: "dotted", fields: [], jobs: 0 }],
      [{ id: "x", handle: "x", name: "X", hops: 1, via: null }, { id: b.co.id, handle: "b", name: "B", hops: 2, via: "x" }], () => "#000");
    expect(m.nodes.filter((n) => n.id === b.co.id)).toHaveLength(1);
    expect(m.total).toBe(2);
  });
});

describe("Week 3 close: withdrawn reads Withdrawn, an offer back confirms (Q30, Q27)", () => {
  it("a withdrawn offer reads Withdrawn to both sides, not Expired; 0063 relabels the ones withdrawn before", async () => {
    // @spec §Vouches · 4, 9
    await fields();
    const a = await company(); const c = await company();
    const w = shows(await offer({ toCompanyId: c.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    expect((await withdraw({ vouchId: w.vouchId }, { actor: a.actor })).ok).toBe(true);
    expect((await requestsSentBy(a.co.id)).map((r) => stateWord("request", r.state))).toEqual(["Withdrawn"]);
    expect((await requestsFor(c.co.id)).map((r) => stateWord("request", r.state))).toEqual(["Withdrawn"]);
    await db().updateTable("requests").set({ state: "expired" }).where("subject_id", "=", w.vouchId).execute(); // as withdraw left it before
    await rerunMigration("0063_withdrawn_unscanned");
    expect((await requestsSentBy(a.co.id)).map((r) => r.state)).toEqual(["withdrawn"]);
  });

  it("an offer back to a company whose offer waits, or was ignored, confirms theirs: one vouch, on both records, told to them", async () => {
    // @spec §Vouches · 1, 3, 4, L136
    await fields();
    for (const ignoredFirst of [false, true]) {
      const a = await company(); const b = await company();
      const v = shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
      if (ignoredFirst) expect((await ignore({ vouchId: v.vouchId }, { actor: b.actor })).ok).toBe(true);
      const said = await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2025 }, { actor: b.actor });
      expect(said.ok && said.says).toContain("your offer confirms theirs: Protocol Engineering, 2026."); // theirs is kept, not the 2025 just chosen
      const back = shows(said);
      expect(back.vouchId).toBe(v.vouchId);
      expect((await pairVouch(a.co.id, b.co.id)).map((x) => x.state)).toEqual(["confirmed"]);
      expect((await vouchesOn(b.co.id)).length).toBe(1);
      expect((await db().selectFrom("requests").select("state").where("subject_id", "=", v.vouchId).executeTakeFirstOrThrow()).state).toBe("accepted");
      expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", a.p.id).execute()).map((n) => n.kind)).toContain("vouch.confirmed");
      expect(await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2026 }, { actor: b.actor })).toMatchObject({ ok: false, code: "already-pair" });
    }
  });

  it("the offer back counts in the offering company's monthly ceiling, and is refused past it", async () => {
    // @spec §Vouches · 7, U4
    await fields();
    const a = await company(); const b = await company(); const c = await company();
    const targets = await Promise.all(Array.from({ length: MONTHLY_CEILING - 1 }, () => company()));
    for (const t of targets) shows(await offer({ toCompanyId: t.co.id, fieldId: "PR", year: 2026 }, { actor: b.actor }));
    shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: a.actor }));
    shows(await offer({ toCompanyId: b.co.id, fieldId: "PR", year: 2026 }, { actor: c.actor }));
    expect((await offer({ toCompanyId: a.co.id, fieldId: "PR", year: 2026 }, { actor: b.actor })).ok).toBe(true); // the fifth this month
    expect(await offer({ toCompanyId: c.co.id, fieldId: "PR", year: 2026 }, { actor: b.actor })).toMatchObject({ ok: false, code: "ceiling" });
    expect((await db().selectFrom("vouches").select("state").where("from_company_id", "=", c.co.id).executeTakeFirstOrThrow()).state).toBe("offered");
  });

  it("the year picker reaches back 30 years, and the act takes what it offers, not one year more", async () => {
    // @spec §Vouches · 1
    const year = new Date().getFullYear();
    const html = renderToStaticMarkup(OfferVouch({ toCompanyId: crypto.randomUUID(), fields: [{ id: "PR", name: "Protocol Engineering" }] }));
    expect(html.match(/<option[^>]*>\d{4}<\/option>/g)?.length).toBe(VOUCH_YEARS + 1);
    expect(html).toContain(`<option>${year - VOUCH_YEARS}</option>`);
    expect(OfferInput.safeParse({ toCompanyId: crypto.randomUUID(), fieldId: "PR", year: year - VOUCH_YEARS }).success).toBe(true);
    expect(OfferInput.safeParse({ toCompanyId: crypto.randomUUID(), fieldId: "PR", year: year - VOUCH_YEARS - 1 }).success).toBe(false);
  });
});
