import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import { JobSituation } from "../ui/JobSituation";

const tz = { timezone: "Europe/London", dateFormat: "d MMM yyyy" } as never;
const job = (over: Record<string, unknown> = {}) => ({ code: "J-FEAAAC2", state: "paid", price: 120000n, currency: "GBP", deadline: null, poster_name: "R26 Works", holder_name: "Kestrel Audits", viewerIsPoster: false, viewerIsHolder: false, withdrawn_reason: null, paymentTerms: { hold: "on_accept" }, ...over });
const facts = { repostCode: null, disputedBy: null, disputedAt: null, invoiceNumber: null, iConfirmed: false, posterTicked: true, holderTicked: true, confirmedBy: [], endedAt: null };
const hold = { state: "released", amount: 120000n, currency: "GBP", payee_minor: 117000n, fee_minor: 3000n, rail_release_ref: "r" as string | null, releasePending: false };
const say = (j: ReturnType<typeof job>, h: typeof hold | null) => renderToStaticMarkup(<JobSituation job={j} hold={h} facts={facts} tz={tz} />);

describe("a job's sentence tells a stranger nothing about its money (26 C-9; DEVIATIONS 2026-10-17)", () => {
  it("a settled job reads as done to a stranger, with no amount released; the sides read the money", () => {
    const stranger = say(job(), null);
    expect(stranger).toContain("both sides confirmed the work");
    expect(stranger).not.toMatch(/released|£|paid/);
    expect(say(job({ state: "confirmed" }), null)).not.toMatch(/released|£/);
    expect(say(job({ viewerIsHolder: true }), hold)).toContain("released to you");
  });

  it("a job handed back says nothing to a stranger about whether money was held", () => {
    const stranger = say(job({ state: "handed_back" }), null);
    expect(stranger).toContain("Handed back by Kestrel Audits");
    expect(stranger).not.toMatch(/money|£|Re-post/);
    expect(say(job({ state: "handed_back", viewerIsPoster: true, paymentTerms: { hold: "none" } }), null)).toContain("No money was held");
  });
});

describe("a release waiting on the operator says when to expect it (26 C-32)", () => {
  it("the payee reads how long the confirmation takes", () => {
    const held = { ...hold, state: "released", rail_release_ref: null, releasePending: true };
    expect(say(job({ state: "confirmed", viewerIsHolder: true }), held)).toContain("an operator confirms it within two working days");
  });

  it("a hold never paid in is not 'being released': the poster is sent to fund it, the holder waits on them", () => {
    const pending = { ...hold, state: "pending", payee_minor: null, fee_minor: null, rail_release_ref: null } as unknown as typeof hold;
    const poster = say(job({ state: "confirmed", viewerIsPoster: true }), pending);
    expect(poster).toContain("never paid in");
    expect(poster).toContain('href="/money#fund"');
    expect(poster).not.toContain("being released");
    const holder = say(job({ state: "confirmed", viewerIsHolder: true }), pending);
    expect(holder).toContain("Waiting on R26 Works to fund £1,200;");
    expect(holder).not.toContain("being released");
    expect(poster).toContain("Your move: ");
    const viewer = renderToStaticMarkup(<JobSituation job={job({ state: "confirmed", viewerIsPoster: true })} hold={pending} facts={facts} tz={tz} canAct={false} />);
    expect(viewer).toContain("An owner or a manager on your side has the move");
    const operator = say(job({ state: "confirmed" }), pending);
    expect(operator).toContain("Waiting on R26 Works to fund £1,200; it is released to Kestrel Audits");
    expect(operator).not.toContain("being released");
  });

  it("ended after the payer said it was sent: never 'nothing is owed back'; it is sent back if it arrives (review #1)", () => {
    const late = { ...hold, state: "cancelled", payee_minor: null, fee_minor: null, rail_release_ref: null, rail: "manual", rail_ref: "PT-1", payer_sent_at: new Date() } as unknown as typeof hold;
    const poster = say(job({ state: "handed_back", viewerIsPoster: true }), late);
    expect(poster).not.toContain("nothing is owed back");
    expect(poster).toContain("No money had arrived when it ended.");
    expect(poster).toContain("You said the £1,200 transfer was sent: if it arrives, an operator sends it back to you");
    expect(say(job({ state: "handed_back", viewerIsPoster: true }), { ...late, payer_sent_at: null } as unknown as typeof hold)).toContain("nothing is owed back");
  });

  it("details out: the poster is told to send it and say so; said to be sent: it waits on an operator, for both sides (0055)", () => {
    const out = { ...hold, state: "pending", payee_minor: null, fee_minor: null, rail_release_ref: null, rail: "manual", rail_ref: "PT-J-X-1" } as unknown as typeof hold;
    expect(say(job({ state: "confirmed", viewerIsPoster: true }), out)).toContain("Send it quoting PT-J-X-1, then");
    expect(say(job({ state: "accepted", viewerIsPoster: true }), out)).toContain("say it is sent on Money");
    const sent = { ...out, payer_sent_at: new Date("2026-10-25T09:00:00Z") } as unknown as typeof hold;
    const poster = say(job({ state: "accepted", viewerIsPoster: true }), sent);
    expect(poster).toContain("You said the £1,200 transfer is sent on 25 Oct 2026. Waiting on an operator to see it arrive");
    expect(poster).not.toContain("Your move");
    expect(say(job({ state: "accepted", viewerIsHolder: true }), sent)).toContain("R26 Works says £1,200 is sent. Nothing is held until an operator sees it arrive");
    expect(say(job({ state: "confirmed", viewerIsHolder: true }), sent)).toContain("R26 Works says the £1,200 transfer is sent; once an operator sees it arrive it is released to you");
  });
});

describe("a hand-back before the money was paid in owes nothing back (walkthrough 2026-10-23 J16)", () => {
  const cancelled = { ...hold, state: "cancelled", payee_minor: null, fee_minor: null, rail_release_ref: null } as unknown as typeof hold;
  const refunded = { ...hold, state: "refunded", payee_minor: null, fee_minor: null, rail_release_ref: null } as unknown as typeof hold;
  it("the poster reads that nothing was held, never an amount owed back", () => {
    const poster = say(job({ state: "handed_back", viewerIsPoster: true }), cancelled);
    expect(poster).toContain("No money was held, so nothing is owed back.");
    expect(poster).not.toContain("owed back to you");
    expect(say(job({ state: "handed_back", viewerIsHolder: true }), cancelled)).not.toContain("goes back to");
  });
  it("a funded hand-back still reads the refund", () => {
    expect(say(job({ state: "handed_back", viewerIsPoster: true }), refunded)).toContain("£1,200 is owed back to you; an operator sends it");
    expect(say(job({ state: "handed_back", viewerIsHolder: true }), refunded)).toContain("The £1,200 goes back to R26 Works.");
  });
  it("the money road draws no step done for a cancelled hold", async () => {
    const { MoneyRoad } = await import("../ui/job/parts");
    const road = renderToStaticMarkup(<MoneyRoad hold={{ ...cancelled, rail_ref: null } as never} holds jobState="handed_back" poster="R26 Works" holder="Kestrel Audits" invoice={null} ticks={{ poster: false, holder: false }} />);
    expect(road).toContain("Nothing paid in");
    expect(road).toContain("Hold cancelled");
    expect(road).not.toContain('data-s="done"');
    expect(road).not.toContain("✓");
  });
  it("the money road names a refund, a split and a freeze on its own stops, with the facts as chips and no sentences", async () => {
    const { MoneyRoad } = await import("../ui/job/parts");
    const road = (h: Record<string, unknown>, jobState = "handed_back", t = { poster: false, holder: false }) => renderToStaticMarkup(<MoneyRoad hold={{ ...hold, rail_ref: null, ...h } as never} holds jobState={jobState} poster="R26 Works" holder="Kestrel Audits" invoice={null} ticks={t} />);
    const back = road({ state: "refunded", payee_minor: null, fee_minor: null, rail_release_ref: null });
    expect(back).toContain("Refunded");
    expect(back).toContain("Refund owed");
    expect(back).toContain("Back to R26 Works");
    expect(back).toContain('aria-current="step"');
    const split = road({ state: "split", payee_minor: 117000n, fee_minor: 3000n, rail_release_ref: null }, "disputed");
    expect(split).toContain("Split, release pending");
    expect(split).toContain("Share £1,200 of £1,200");
    const frozen = road({ state: "frozen", payee_minor: null, fee_minor: null, rail_release_ref: null }, "disputed");
    expect(frozen).toContain("Frozen");
    expect(frozen).toContain("Waits on an operator");
    expect(frozen).not.toMatch(/A dispute froze it|An operator decides/);
    const settled = road({ rail_release_ref: "r" }, "paid", { poster: true, holder: true });
    expect(settled.match(/data-s="done"/g)?.length).toBe(5);
    expect(settled).toContain("Released");
    expect(settled).not.toContain("Both ticks released it");
    expect(renderToStaticMarkup(<MoneyRoad hold={null} holds={false} jobState="open" poster="R26 Works" holder="Kestrel Audits" invoice={null} ticks={{ poster: false, holder: false }} />)).toContain("Paid outside Pantara");
  });
});

describe("why a builder's score did not move (client call 2026-12-07)", () => {
  it("is said to the builder alone, with the score a press away", () => {
    const draw = (over: Record<string, unknown>, unscored: string | null) => renderToStaticMarkup(<JobSituation job={job(over)} hold={hold} facts={{ ...facts, unscored }} tz={tz} />);
    expect(draw({ viewerIsHolder: true }, "/record/kestrel#score")).toMatch(/It counts in your <a href="\/record\/kestrel#score">score<\/a> once R26 Works is verified\./);
    expect(draw({ viewerIsHolder: true }, null)).not.toContain("is verified");
    expect(draw({ viewerIsPoster: true }, "/record/kestrel#score")).not.toContain("is verified");
  });
});
