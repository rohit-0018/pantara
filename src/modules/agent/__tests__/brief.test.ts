// The brief a cut reads (QA 2026-11-14): every question the Studio asked with the member's own answer, read back from the stored turns,
// what they declined, and a round answered in part. Pure: no database, no network.
import { describe, it, expect } from "vitest";
import { roundBrief, briefOf, firstAsk } from "../brief";
import { answerMessage, DONT_KNOW, ALL_OF_THESE, SKIP_ASK, SKIP_BEFORE } from "../ask";
import { budgetAnswer } from "../catalogue";

const qs = [
  { q: "What cuisine?", options: ["Italian", "Thai; spicy", "Fish, chips, and pies"] },
  { q: "How many seats?", options: ["Under 30", "30-60"] },
  { q: "Which extras?", options: ["Website", "Delivery apps", "Signage"], multi: true },
];

describe("a round read back", () => {
  it("still reads answers sent before 2026-11-25 as one line joined by \"; \"", () => {
    expect(roundBrief(qs, "What cuisine? Italian; How many seats? Under 30")).toEqual([
      { q: "What cuisine?", a: "Italian", state: "answered", offered: ["Thai; spicy", "Fish, chips, and pies"] },
      { q: "How many seats?", a: "Under 30", state: "answered", offered: ["30-60"] },
      { q: "Which extras?", a: "", state: "skipped" },
    ]);
  });

  it("splits on the questions' own words, so answers may hold commas, semicolons and question marks", () => {
    const msg = answerMessage(qs, { 0: ["Fish, chips, and pies"], 1: ["Under 30"], 2: ["Website", "Signage"] });
    expect(roundBrief(qs, msg)).toEqual([
      { q: "What cuisine?", a: "Fish, chips, and pies", state: "answered", offered: ["Italian", "Thai; spicy"] },
      { q: "How many seats?", a: "Under 30", state: "answered", offered: ["30-60"] },
      { q: "Which extras?", a: "Website, Signage", state: "answered", offered: ["Delivery apps"] },
    ]);
  });

  it("reads I don't know as an assumption to make, a question left out as skipped, and All of these as nothing declined", () => {
    const msg = answerMessage(qs, { 0: [DONT_KNOW], 2: [ALL_OF_THESE] });
    expect(roundBrief(qs, msg)).toEqual([
      { q: "What cuisine?", a: DONT_KNOW, state: "unknown" },
      { q: "How many seats?", a: "", state: "skipped" },
      { q: "Which extras?", a: "all of these (Website, Delivery apps, Signage)", state: "answered" },
    ]);
  });

  it("keeps typed words beside a pick, and a skip leaves every question to the cut", () => {
    expect(roundBrief(qs, answerMessage(qs, { 1: ["30-60"] }, { 1: "with a terrace" }))[1]).toEqual({ q: "How many seats?", a: "30-60, with a terrace", state: "answered", offered: ["Under 30"] });
    expect(roundBrief(qs, SKIP_ASK).map((b) => b.state)).toEqual(["skipped", "skipped", "skipped"]);
    expect(roundBrief(qs, SKIP_BEFORE).map((b) => b.state)).toEqual(["skipped", "skipped", "skipped"]); // a skip said in the words it had before (design/34 cycle 5)
    expect(SKIP_ASK).toBe("Skip — go with what is usual");
  });

  it("takes a free reply that names no question as one answer to the round", () => {
    expect(roundBrief(qs, "Thai, about 40 seats, no extras")).toEqual([{ q: "Reply to: What cuisine? / How many seats? / Which extras?", a: "Thai, about 40 seats, no extras", state: "answered" }]);
  });
});

describe("the conversation's brief", () => {
  const ask = (questions: typeof qs) => ({ role: "assistant", body: "Pick from the choices.", parts: [{ type: "ask", questions }] });
  it("gathers every round since the last cut, and the round the current message answers", () => {
    const turns = [
      { role: "member", body: "I want a restaurant" }, ask(qs.slice(0, 1)), { role: "member", body: "What cuisine? Italian" },
      ask(qs.slice(1, 2)),
    ];
    expect(briefOf(turns, "How many seats? Under 30").map((b) => [b.q, b.a])).toEqual([["What cuisine?", "Italian"], ["How many seats?", "Under 30"]]);
    expect(firstAsk(turns)).toBe("I want a restaurant");
  });

  it("starts again after a cut was made", () => {
    const turns = [ask(qs.slice(0, 1)), { role: "member", body: "What cuisine? Thai; spicy" }, { role: "assistant", body: "Done: Cut into 4 jobs.", parts: [{ type: "did", act: "studio.decompose", ok: true, says: "Cut" }] }, ask(qs.slice(1, 2)), { role: "member", body: "How many seats? 30-60" }];
    expect(briefOf(turns).map((b) => b.q)).toEqual(["How many seats?"]);
  });

  it("reads an older turn kept without parts from its Asked line", () => {
    expect(briefOf([{ role: "assistant", body: "Asked: What cuisine? / How many seats?" }, { role: "member", body: "What cuisine? Thai; How many seats? Under 30" }]).map((b) => b.a)).toEqual(["Thai", "Under 30"]);
  });
});

describe("the budget the member picked", () => {
  const b = (q: string, a: string) => [{ q, a, state: "answered" as const }];
  it("is read from the answer, not the model: a ceiling as a figure, a floor as a floor (QA 2026-11-14)", () => {
    expect(budgetAnswer(b("What is your budget for this?", "Up to £25,000"))).toEqual({ amount: 25000, over: false, currency: "GBP" });
    expect(budgetAnswer(b("What is your budget?", "Over £100,000"))).toEqual({ amount: 100000, over: true, currency: "GBP" });
    expect(budgetAnswer(b("What is your budget?", "about 40k"))).toEqual({ amount: 40000, over: false });
    expect(budgetAnswer(b("What is your budget?", "£30,000 to £75,000"))).toEqual({ amount: 75000, over: false, currency: "GBP" });
    expect(budgetAnswer(b("What is your budget?", "£50,000 by March 2027"))).toEqual({ amount: 50000, over: false, currency: "GBP" });
    expect(budgetAnswer(b("What is your budget?", "30k to 75k across 6 months"))).toEqual({ amount: 75000, over: false });
    expect(budgetAnswer(b("What is your budget?", "£500 by 2026"))).toEqual({ amount: 500, over: false, currency: "GBP" }); // a year beside a small sum is never the budget (review of #38)
    expect(budgetAnswer(b("What is your budget?", "5k across 12 months"))).toEqual({ amount: 5000, over: false });
    expect(budgetAnswer(b("What is your budget?", "2000"))).toEqual({ amount: 2000, over: false }); // a bare figure alone still counts
    expect(budgetAnswer(b("What is your budget?", "8000 before 2027"))).toEqual({ amount: 8000, over: false });
    expect(budgetAnswer(b("What is your budget?", "I don't know"))).toBeNull();
    expect(budgetAnswer(b("Should the shop show prices?", "Up to £25,000"))).toBeNull();
  });
  it("is the budget question's answer, not a later spend on one part", () => {
    expect(budgetAnswer([{ q: "What is your budget for this?", a: "Up to £25,000", state: "answered" }, { q: "How much will you spend on ads a month?", a: "£500", state: "answered" }])).toEqual({ amount: 25000, over: false, currency: "GBP" });
  });
  it("keeps the currency it was said in, lakh and crore read as figures (QA 2026-12-12 #49)", () => {
    expect(budgetAnswer(b("What is your budget?", "within ₹8 lakh"))).toEqual({ amount: 800_000, over: false, currency: "INR" });
    expect(budgetAnswer(b("What is your budget?", "about 1.5 crore rupees"))).toEqual({ amount: 15_000_000, over: false, currency: "INR" });
    expect(budgetAnswer(b("What is your budget?", "8 lakh"))).toEqual({ amount: 800_000, over: false, currency: "INR" });
    expect(budgetAnswer(b("What is your budget?", "$40k"))).toEqual({ amount: 40_000, over: false, currency: "USD" });
    expect(budgetAnswer(b("What is your budget?", "Up to £25,000"))).toEqual({ amount: 25_000, over: false, currency: "GBP" });
    expect(budgetAnswer(b("What is your budget?", "about 40k"))).toEqual({ amount: 40_000, over: false });
    for (const said of ["40k over 2 years", "30k for our partners", "about 50k, Europe launch"]) expect(budgetAnswer(b("What is your budget?", said))).not.toHaveProperty("currency");
    expect(budgetAnswer(b("What is your budget?", "Rs. 5 lakh"))).toEqual({ amount: 500_000, over: false, currency: "INR" });
    expect(budgetAnswer(b("What is your budget?", "3 lakhs"))).toMatchObject({ amount: 300_000 });
    expect(budgetAnswer(b("What is your budget?", "2 lac"))).toMatchObject({ amount: 200_000 });
    expect(budgetAnswer(b("What is your budget?", "Over ₹1 crore"))).toEqual({ amount: 10_000_000, over: true, currency: "INR" });
    expect(budgetAnswer(b("What is your budget?", "£8 lakh"))).toEqual({ amount: 800_000, over: false, currency: "GBP" });
  });
});

describe("the answers as the member's message (2026-11-25: one run-on block)", () => {
  it("puts each question on its own line, its answer under it, a blank line between, and reads it back", () => {
    const msg = answerMessage(qs, { 0: ["Italian"], 1: ["Under 30"] });
    expect(msg).toBe("What cuisine?\nItalian\n\nHow many seats?\nUnder 30");
    expect(roundBrief(qs, msg).map((x) => [x.a, x.state])).toEqual([["Italian", "answered"], ["Under 30", "answered"], ["", "skipped"]]);
  });
});
