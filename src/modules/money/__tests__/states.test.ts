import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { runOnce } from "@/core/jobs";
import "../jobs";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { fundHold, confirmReceipt } from "../acts/fund";
import { recordRelease } from "../acts/settle";
import { holdForJob, MONEY_STATES } from "../queries";
import { moneyBoard } from "../money-queries";
import { moneyStates } from "../state-queries";
import { reasonFor } from "../ui/money/reasons";
import { WhenItMoves } from "../ui/money/WhenItMoves";
import { MoneyView } from "../ui/money/MoneyView";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function job(poster: Actor, title: string, price: string, terms: Record<string, unknown> = {}) {
  return shows(await post({ title, description: "", fieldId: "PR", price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0, ...terms }, visibility: "public" }, { actor: poster }));
}
async function taken(poster: Actor, holder: Actor, title: string, price: string, terms: Record<string, unknown> = {}) {
  const j = await job(poster, title, price, terms);
  const a = await acceptNow({ jobId: j.jobId }, { actor: holder }); if (!a.ok) throw new Error(a.says);
  return j;
}
async function funded(jobId: string, poster: Actor, op: Actor) {
  const h = (await holdForJob(jobId))!;
  await fundHold({ holdId: h.id }, { actor: poster });
  await confirmReceipt({ holdId: h.id, reference: `R-${h.id.slice(0, 6)}` }, { actor: op });
  return h;
}

describe("money's four states", () => {
  it("partition the viewer's holds, each tile the amount its figure sums; outside-Pantara work, the unpaid and up front sit beside them; an outsider sees none of it", async () => {
    // legacy/src/app/money/page.tsx (four positions, When it moves, carrying unpaid); GUIDELINES §3 visibility
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(); const holder = await company(); const outsider = await company();
    const op = await actorFor((await makePerson({ operator: true })).id);
    const held = await taken(poster.actor, holder.actor, "Held one", "100000", { upfrontPct: 10 });
    await funded(held.jobId, poster.actor, op);
    const owed = await taken(poster.actor, holder.actor, "Delivered one", "50000");
    await funded(owed.jobId, poster.actor, op);
    await deliver({ jobId: owed.jobId }, { actor: holder.actor });
    const unfunded = await taken(poster.actor, holder.actor, "Unfunded one", "30000");
    const outside = await taken(poster.actor, holder.actor, "Outside one", "20000", { hold: "none" });
    const settled = await taken(poster.actor, holder.actor, "Settled one", "40000");
    const sh = await funded(settled.jobId, poster.actor, op);
    await deliver({ jobId: settled.jobId }, { actor: holder.actor });
    await confirm({ jobId: settled.jobId }, { actor: holder.actor }); await confirm({ jobId: settled.jobId }, { actor: poster.actor });
    await runOnce(10_000, "test");
    expect((await recordRelease({ holdId: sh.id, reference: "TRF-S" }, { actor: op })).ok).toBe(true);
    await job(poster.actor, "Open with up front", "60000", { upfrontPct: 25 });

    const h = await moneyStates(holder.co.id);
    const codes = (k: (typeof MONEY_STATES)[number]) => h.states[k].rows.map((r) => r.code);
    expect(codes("held")).toEqual([held.code]);
    expect(codes("owed")).toEqual([owed.code]);
    expect(codes("owing")).toEqual([]);
    expect(codes("settled")).toEqual([settled.code]);
    // one whole: no hold in two states, and every tile is the amount its figure sums
    const all = MONEY_STATES.flatMap((k) => h.states[k].rows.map((r) => r.id));
    expect(new Set(all).size).toBe(all.length);
    for (const k of MONEY_STATES) expect(h.states[k].rows.reduce((t, r) => t + r.shown, 0n)).toBe(h.states[k].by.GBP ?? 0n);
    expect(h.states.owed.by.GBP).toBe(50000n); // before the fee: the fee is fixed when it releases
    expect(reasonFor("owed", h.states.owed.rows[0]!)).toEqual({ say: "Needs your tick", tone: "you" });
    expect(reasonFor("held", h.states.held.rows[0]!)).toEqual({ say: "Held for your work", tone: "wait" });
    expect(h.carried.map((c) => [c.code, c.kind])).toEqual([[unfunded.code, "unfunded"], [outside.code, "outside"]]);
    expect(h.outside.map((o) => o.code)).toEqual([outside.code]);
    expect(h.upfront).toEqual({ GBP: 10000n }); // 10% of the held one; nothing else of theirs pays on signing
    expect(h.market.n).toBeGreaterThanOrEqual(1);

    const p = await moneyStates(poster.co.id);
    expect(p.states.owing.rows.map((r) => r.code).sort()).toEqual([owed.code, unfunded.code].sort());
    expect(reasonFor("owing", p.states.owing.rows.find((r) => r.code === unfunded.code)!).say).toBe("Not paid in");
    expect(p.states.owing.rows.find((r) => r.code === owed.code) && reasonFor("owing", p.states.owing.rows.find((r) => r.code === owed.code)!).say).toBe("Needs your tick");
    expect(p.carried).toEqual([]); // the poster carries nothing unpaid: they are the one paying
    expect(p.outside.map((o) => o.iAmPoster)).toEqual([true]);
    const pb = await moneyBoard(poster.co.id);
    expect(pb.positions[0]!.net).toBe(pb.positions[0]!.settled + (p.states.owed.by.GBP ?? 0n) - (p.states.owing.by.GBP ?? 0n));

    const o = await moneyStates(outsider.co.id);
    for (const k of MONEY_STATES) expect(o.states[k].n).toBe(0);
    expect([o.outside, o.carried, o.upfront]).toEqual([[], [], {}]);

    // the page says what the rows say
    const hb = await moneyBoard(holder.co.id);
    const when = renderToStaticMarkup(createElement(WhenItMoves, { d: hb, s: h }));
    expect(when).toContain("What you are carrying unpaid");
    expect(when).toContain("Unfunded one");
    const view = renderToStaticMarkup(createElement(MoneyView, { view: "pending", d: hb, s: h }));
    expect(view).toContain("Outside one"); // the row, its reason a short chip (2026-12-08)
    expect(view).toContain(">You hold it</span>");
  });
});

describe("a buyer's cancel alone on Money (QA 2026-12-12 #44)", () => {
  it("reads as cancelled to both sides, a decided split still as a split", () => {
    const row = (iAmPayer: boolean, job_state: string) => ({ iAmPayer, state: "split", job_state, payer_company_id: "a", payee_company_id: "b", ticked_by: [] }) as never;
    expect(reasonFor("settled", row(true, "withdrawn"))).toEqual({ say: "Cancelled, fee kept", tone: "done" });
    expect(reasonFor("settled", row(false, "withdrawn"))).toEqual({ say: "Cancelled, half the fee", tone: "done" });
    expect(reasonFor("settled", row(true, "confirmed")).say).toBe("Split, their part");
  });
});
