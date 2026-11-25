// The defaults on every brief question and how they read to the model (client call 2026-11-07, P3), and a reply folded into steps (P5).
import { describe, it, expect } from "vitest";
import { optionsOf, togglePick, answerMessage, ALL_OF_THESE, DONT_KNOW } from "../ask";
import { stepsOf } from "../ui/steps";
import { openings, ownTradeSays } from "../next";
import { belowAsk } from "../loop";

const features = { q: "What features?", options: ["Chat", "Video", "Files"], multi: true };
const budget = { q: "Budget?", options: ["Low", "High"] };

describe("brief question defaults", () => {
  it("adds All of these to a several-answer question and I don't know to every one, never twice", () => {
    expect(optionsOf(features)).toEqual(["Chat", "Video", "Files", ALL_OF_THESE, DONT_KNOW]);
    expect(optionsOf(budget)).toEqual(["Low", "High", DONT_KNOW]);
    expect(optionsOf({ q: "Q?", options: ["A", "i don't know"], multi: true })).toEqual(["A", DONT_KNOW]);
    expect(optionsOf({ q: "Q?", options: ["A", "B", "All of these"], multi: true })).toEqual(["A", "B", ALL_OF_THESE, DONT_KNOW]);
  });

  it("lets All of these and I don't know stand alone on a several-answer question", () => {
    expect(togglePick(["Chat"], ALL_OF_THESE, true)).toEqual([ALL_OF_THESE]);
    expect(togglePick([ALL_OF_THESE], "Video", true)).toEqual(["Video"]);
    expect(togglePick(["Chat", "Video"], "Chat", true)).toEqual(["Video"]);
    expect(togglePick(["Low"], DONT_KNOW)).toEqual([DONT_KNOW]);
  });

  it("names every option for All of these and asks for the usual choice for I don't know", () => {
    expect(answerMessage([features, budget], { 0: [ALL_OF_THESE], 1: [DONT_KNOW] }))
      .toBe("What features?\nall of these (Chat, Video, Files)\n\nBudget?\nI don't know, assume what is usual and say what you assumed");
    expect(answerMessage([features, budget], { 0: ["Files", "Chat"], 1: ["High"] })).toBe("What features?\nChat, Files\n\nBudget?\nHigh");
  });
});

describe("a reply in steps", () => {
  it("keeps a short reply whole", () => {
    expect(stepsOf("Done. The plan has four jobs.")).toEqual({ lead: "Done. The plan has four jobs.", steps: [] });
  });

  it("leads with the first paragraph and folds the rest", () => {
    const r = stepsOf("Here is the plan.\n\nFirst the brand.\n\n- Logo\n- Colours\n\nThen the site.");
    expect(r.lead).toBe("Here is the plan.");
    expect(r.steps).toEqual(["First the brand.", "- Logo\n- Colours", "Then the site."]);
  });

  it("never folds a written piece the member asked for: an email, a table, code, a piece after a colon (QA 2026-11-14)", () => {
    const email = "Here's a draft you can adapt:\n\nDear Ms Shah,\n\nI am writing to ask about extending my lease.\n\nKind regards,\nSam";
    expect(stepsOf(email)).toEqual({ lead: email, steps: [] });
    expect(stepsOf("They differ.\n\n| | SAFE | Note |\n| --- | --- | --- |\n| Interest | No | Yes |\n\nPick the SAFE.").steps).toEqual([]);
    expect(stepsOf("Run this.\n\n```\nnpm test\n```\n\nThen this.\n\nAnd that.").steps).toEqual([]);
  });

  it("takes the first sentence of a long first paragraph as the lead", () => {
    const long = `A cafe in Central London needs a fit-out first. ${"It costs more than most people expect. ".repeat(10)}`;
    const r = stepsOf(`${long}\n\nThen hire.`);
    expect(r.lead).toBe("A cafe in Central London needs a fit-out first.");
    expect(r.steps[0]).toMatch(/^It costs more/);
    expect(r.steps.at(-1)).toBe("Then hire.");
  });
});

describe("the empty Studio's openings", () => {
  const trades = [{ label: "a", title: "Trade A" }, { label: "b", title: "Trade B" }, { label: "c", title: "Trade C" }, { label: "d", title: "Trade D", own: true, jobs: ["One", "Two"] }, { label: "e", title: "Trade E" }, { label: "f", title: "Trade F" }];
  const asks = ["Ask 1", "Ask 2", "Ask 3", "Ask 4"];
  const base = { draft: { id: "p", objective: "A cafe", threadId: "t" }, waiting: 2, trades, asks };
  it("keeps Carry on and waiting first, own trades next, and mixes trades with asks", () => {
    const o = openings({ ...base, seed: 7 });
    expect(o).toHaveLength(5);
    expect(o[0]!.label).toBe("Carry on: A cafe");
    expect(o[1]!.say).toBe("What is waiting on me?");
    expect(o[2]!.template).toBe("d");
    expect(o.slice(3).some((x) => x.template) && o.slice(3).some((x) => !x.template)).toBe(true);
  });
  it("is the same for one seed and varies across seeds", () => {
    const at = (seed: number) => openings({ draft: null, waiting: 0, trades, asks, seed }).map((x) => x.label).join("|");
    expect(at(42)).toBe(at(42));
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(at)).size).toBeGreaterThan(1);
  });
  it("a trade the company kept says what it is, not only its short title (Rohit 2026-11-09: \"not like Miami home\")", () => {
    expect(ownTradeSays({ title: "Miami home", jobs: ["Site survey", "Interior design.", "Permits", "Build", "Furnish", "Handover"] })).toBe("Miami home again: Site survey, Interior design and 4 more jobs");
    expect(ownTradeSays({ title: "Brand refresh", jobs: ["Logo", "Colours"] })).toBe("Brand refresh again: Logo and Colours");
    expect(ownTradeSays({ title: "Pop-up", jobs: ["Find a site", "Licence", "Fit-out"] })).toBe("Pop-up again: Find a site, Licence and 1 more job");
    expect(ownTradeSays({ title: "Odd one", jobs: [] })).toBe("Odd one again, with the jobs it had last time");
    const o = openings({ draft: null, waiting: 0, trades: [{ label: "own", title: "Miami home", own: true, jobs: ["Site survey", "Interior design"] }, { label: "p", title: "A settlement layer for exchanges" }] });
    expect(o.map((x) => [x.label, x.say])).toEqual([["Miami home again: Site survey and Interior design", "Miami home again: Site survey and Interior design"], ["A settlement layer for exchanges", "A settlement layer for exchanges"]]);
  });
  it("without a seed keeps the old order", () => {
    expect(openings({ draft: null, waiting: 0, trades }).map((x) => x.template)).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("a turn that asks", () => {
  it("says its questions are below, and leaves other uses of above alone", () => {
    expect(belowAsk("Pick from the choices above, or skip.")).toBe("Pick from the choices below, or skip.");
    expect(belowAsk("The Questions above and the options  above")).toBe("The Questions below and the options  below");
    expect(belowAsk("Answer the above questions.")).toBe("Answer the questions below.");
    expect(belowAsk("Prices above £500 need a deposit.")).toBe("Prices above £500 need a deposit.");
  });
});

// a suggested answer on a question (client call 2026-11-24, 51:55): the model's pick is drawn first and marked; the member's answer is sent without the mark
import { askOf } from "../catalogue";
import { RECOMMENDED } from "../ask";
import { roundBrief } from "../brief";
describe("the recommended option", () => {
  it("is moved first and marked, an index out of range or -1 marks nothing, and the answer and the brief read it as its own words", () => {
    const q = (recommended?: number) => askOf({ questions: [{ q: "Which chain?", options: ["Ethereum", "Solana", "Base"], multi: false, ...(recommended !== undefined && { recommended }) }] })[0]!;
    expect(q(2).options).toEqual([`Base${RECOMMENDED}`, "Ethereum", "Solana"]);
    expect(q(-1).options).toEqual(["Ethereum", "Solana", "Base"]);
    expect(q(7).options).toEqual(["Ethereum", "Solana", "Base"]);
    expect(answerMessage([q(2)], { 0: [`Base${RECOMMENDED}`] })).toBe("Which chain?\nBase");
    const b = roundBrief([q(2)], "Which chain? Base");
    expect(b[0]).toMatchObject({ state: "answered", a: "Base" });
    expect(b[0]!.offered).toEqual(["Ethereum", "Solana"]); // declined: the two not picked, never the pick itself
  });
});
