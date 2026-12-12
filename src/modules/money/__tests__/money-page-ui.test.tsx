// Money redone after the client call of 2026-11-26 (36:56, Kirill: "You need to understand what you're getting paid, when you're getting
// paid, when it lands. Clean data display."): what is coming and when it lands, what you owe and when, money in and out by month. Real rows
// on real Postgres, drawn the way the page draws them.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/money", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { db } from "@/core/db/client";
import { runOnce } from "@/core/jobs";
import "../jobs";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm, dispute } from "@/modules/jobs/acts/move";
import { fundHold, confirmReceipt } from "../acts/fund";
import { recordRelease } from "../acts/settle";
import { holdForJob } from "../queries";
import { moneyBoard } from "../money-queries";
import { moneyStates } from "../state-queries";
import { owedOf } from "../owed";
import { Coming, comingOf } from "../ui/money/Coming";
import { Owe } from "../ui/money/Owe";
import { InOut, InOutChart, monthsOf } from "../ui/money/InOut";
import { Held } from "../ui/money/Side";
import { saidOf, ListDoors } from "../ui/money/Door";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const inDays = (n: number) => new Date(Date.now() + n * 86400_000);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/£ /g, "£"); // the symbol is drawn smaller, in its own span
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function taken(poster: Actor, holder: Actor, title: string, price: string, terms: Record<string, unknown> = {}) {
  const j = shows(await post({ title, description: "", fieldId: "PR", price, currency: "GBP", deadline: inDays(3), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0, ...terms }, visibility: "public" }, { actor: poster }));
  const a = await acceptNow({ jobId: j.jobId }, { actor: holder }); if (!a.ok) throw new Error(a.says);
  return j;
}
async function funded(jobId: string, poster: Actor, op: Actor) {
  const h = (await holdForJob(jobId))!;
  await fundHold({ holdId: h.id }, { actor: poster });
  await confirmReceipt({ holdId: h.id, reference: `R-${h.id.slice(0, 6)}` }, { actor: op });
  return h;
}

describe("Money says what is coming, what you owe and what was paid, in plain words (Kirill 2026-11-26)", () => {
  it("coming soonest first with when each lands; you owe as cards said in chips; in and out by month; no job codes, no monospace, no dashes", async () => {
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(); const holder = await company();
    const op = await actorFor((await makePerson({ operator: true })).id);
    const held = await taken(poster.actor, holder.actor, "Held one", "100000");
    await funded(held.jobId, poster.actor, op);
    const delivered = await taken(poster.actor, holder.actor, "Delivered one", "50000");
    await funded(delivered.jobId, poster.actor, op);
    await deliver({ jobId: delivered.jobId }, { actor: holder.actor });
    await taken(poster.actor, holder.actor, "Unfunded one", "30000");
    await taken(poster.actor, holder.actor, "Outside one", "20000", { hold: "none" });
    const settled = await taken(poster.actor, holder.actor, "Settled one", "40000");
    const sh = await funded(settled.jobId, poster.actor, op);
    await deliver({ jobId: settled.jobId }, { actor: holder.actor });
    await confirm({ jobId: settled.jobId }, { actor: holder.actor }); await confirm({ jobId: settled.jobId }, { actor: poster.actor });
    await runOnce(10_000, "test");
    expect((await recordRelease({ holdId: sh.id, reference: "TRF-S" }, { actor: op })).ok).toBe(true);

    // the holder: what is coming, soonest first, each with when it lands
    const [hb, hs] = await Promise.all([moneyBoard(holder.co.id), moneyStates(holder.co.id)]);
    const c = comingOf(hb, hs, "UTC");
    expect(c.rows.map((r) => [r.title, r.stage])).toEqual([["Your Pantara balance", "ready"], ["Delivered one", "tick"], ["Held one", "work"], ["Unfunded one", "unpaid"], ["Outside one", "outside"]]);
    expect(c.rows.find((r) => r.title === "Delivered one")).toMatchObject({ when: "When you confirm delivery", mine: true, amount: 50000n });
    expect(c.rows.find((r) => r.title === "Held one")!.when).toMatch(/^After you deliver, due /);
    expect(c.rows.find((r) => r.title === "Unfunded one")).toMatchObject({ when: "Not paid in yet by the buyer", amount: null }); // what the buyer has not paid in is never a figure
    expect(c.total).toEqual({ GBP: 190000n }); // the balance £400 and the £1,500 held for the work, the whole price: the fee is the buyer's
    // the overview since 2026-12-07: one card, the bar by how close it is with each stage a press, then the rows
    const coming = renderToStaticMarkup(<Coming d={hb} s={hs} tz="UTC" />);
    expect(coming).toContain('aria-pressed="true"'); // All, until a stage is pressed
    expect(text(coming)).toContain("Ready now £400");
    expect(text(coming)).toContain("Work in progress £1,000");
    expect(text(coming)).toContain("Ready to pay out to your bank");
    expect(text(coming)).toContain("Paid to you directly, outside Pantara");
    expect(coming).toMatch(/aria-label="£1,900 by when it lands: Ready now £400, Waiting on a tick £500, Work in progress £1,000"/);

    // the holder's history: what was paid, by month and line by line, and the figure that opens every payment
    const months = monthsOf([...hb.received, ...hb.paidOut], "GBP", "UTC");
    expect(months).toHaveLength(6);
    expect(months.at(-1)).toMatchObject({ inn: 40000n, out: 0n });
    const inOut = renderToStaticMarkup(<><InOutChart d={hb} tz="UTC" /><InOut d={hb} tz="UTC" /></>);
    expect(inOut).toContain('aria-label="£400 paid to you, from 1 job"');
    expect(text(inOut)).toContain("Settled one");
    expect(inOut).toContain('role="img"');
    // with one list open, the other lists stay one press away as figures
    const doors = renderToStaticMarkup(<ListDoors d={hb} at="paid" />);
    expect(doors).toContain('aria-label="£400 paid to you, from 1 job"');
    expect(doors).toContain('aria-label="£1,500 held for your work, from 2 jobs"');

    // the poster: what to pay and when, by step, with the work delivered to it that waits on its tick
    const [pb, ps] = await Promise.all([moneyBoard(poster.co.id), moneyStates(poster.co.id)]);
    expect(saidOf(pb)).toBe("1 job needs your payment. 1 delivered job waits on your tick.");
    const owe = renderToStaticMarkup(<Owe d={pb} s={ps} owed={await owedOf(poster.co.id)} fundGates={pb.toFund.map(() => ({ ok: true as const }))} tz="UTC" />);
    expect(owe).toMatch(/<h2 id="fund-h"[^>]*>You owe <span[^>]*>2<\/span><\/h2>/); // the hold to pay in, and the fee on the work paid outside Pantara
    expect(text(owe)).toMatch(/Fee to Pantara Due \d{2} [A-Z][a-z]{2} \d{4}/); // what the card is and when it is due, as its chips (2026-12-07)
    expect(text(owe)).toContain("Fee on work paid outside Pantara");
    expect(text(owe)).toContain("Needs your payment");
    expect(text(owe)).toContain("Fund it · bank transfer details");
    expect(owe).toMatch(/<h2 id="tick-h"[^>]*>Confirm delivery <span[^>]*>1<\/span><\/h2>/); // the work delivered to it, each with the way to confirm
    expect(text(owe)).toContain("Confirm it is done");
    expect(owe).not.toContain("Step 2 of"); // the step bars are off the overview
    // handed the job's own card face (the page draws it with the jobs module's), a card about a job leads with it as the door to the job
    const faced = renderToStaticMarkup(<Owe d={pb} s={ps} owed={await owedOf(poster.co.id)} fundGates={pb.toFund.map(() => ({ ok: true as const }))} tz="UTC" faces={{ [pb.toFund[0]!.job_id]: <span data-face>THE FACE</span> }} />);
    expect(faced).toMatch(new RegExp(`<a[^>]*href="/jobs/${pb.toFund[0]!.code}"[^>]*><span data-face="true">THE FACE</span></a>`));
    expect(text(faced)).toContain("Needs your payment"); // and what the money needs beside it
    // once the details are given, the card says how to pay in three plain steps (the owner 2026-12-07: "I don't understand what this is")
    expect(text(owe)).not.toContain("How to pay"); // nothing to quote yet
    shows(await fundHold({ holdId: pb.toFund[0]!.id }, { actor: poster.actor }));
    const pb2 = await moneyBoard(poster.co.id);
    const paying = text(renderToStaticMarkup(<Owe d={pb2} s={ps} owed={[]} fundGates={pb2.toFund.map(() => ({ ok: true as const }))} tz="UTC" bank="Pantara Ltd, 00-00-00, 12345678" />));
    expect(paying).toMatch(/How to pay 1 Send exactly £[\d,.]+ 2 To this bank account Pantara Ltd, 00-00-00, 12345678 Copy 3 Use this as the payment reference, so we can match it PT-\S+ Copy/);
    expect(paying).toContain("sent the transfer"); // and the button that says it is on its way
    // what it paid in that is held is a row of the side column, a door to the jobs behind it
    expect(renderToStaticMarkup(<Held d={pb} />)).toMatch(/aria-label="£[\d,.]+ you paid in, held, from \d+ jobs?"/);

    for (const html of [coming, inOut, owe]) {
      expect(html.replace(/rounded-\[7px\] font-mono/g, "")).not.toContain("font-mono"); // the field mark (ui/proto) is an icon; its code is read aloud only
      for (const code of [held.code, delivered.code, settled.code]) expect(text(html)).not.toContain(code); // the title is the door, the code only in its link
      expect(text(html)).not.toMatch(/[—–]|--/);
    }
  });
  it("a dispute with nothing paid in is not a payment to make (QA 2026-12-12 #42)", async () => {
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(); const holder = await company();
    const j = await taken(poster.actor, holder.actor, "Disputed unpaid", "30000");
    await deliver({ jobId: j.jobId }, { actor: holder.actor });
    shows(await dispute({ jobId: j.jobId, reason: "It is not what I asked for." }, { actor: poster.actor }));
    const [pb, ps] = await Promise.all([moneyBoard(poster.co.id), moneyStates(poster.co.id)]);
    expect(pb.toFund.map((h) => h.code)).not.toContain(j.code);
    expect(saidOf(pb)).not.toContain("needs your payment");
    expect(ps).toBeDefined();
  });
});
