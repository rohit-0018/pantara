// The plan's objective is the goal alone, never the questions and "I don't know" answers pasted after it (live Studio test, 2026-11-30).
import { describe, it, expect } from "vitest";
import { cleanObjective, pickedTrade } from "../catalogue";
import { tradeToSend } from "../ui/StudioChat";

describe("cleanObjective", () => {
  it("drops the questions and the member's I-don't-know answers, keeps the goal and its facts", () => {
    expect(cleanObjective("Open a 20 seat cafe in Shoreditch, London. No alcohol. Starting from nothing. Do you have a unit to use yet? I don't know, assume what is usual and say what you assumed."))
      .toBe("Open a 20 seat cafe in Shoreditch, London. No alcohol. Starting from nothing.");
  });
  it("drops an 'Answers:' tail and I-don't-know sentences written without the question (live Studio test, 2026-11-30)", () => {
    expect(cleanObjective("I want to open a 20 seat cafe in Shoreditch, London. No alcohol. Budget £50,000. I have nothing yet: no unit, no company. Answers: I don't know whether I have a unit, so assume what is usual. I don't know what the cafe will sell, so assume what is usual."))
      .toBe("I want to open a 20 seat cafe in Shoreditch, London. No alcohol. Budget £50,000. I have nothing yet: no unit, no company.");
    expect(cleanObjective("Open a bakery. I don't know the budget, so assume what is usual.")).toBe("Open a bakery.");
  });
  it("leaves a plain goal alone, and keeps a goal asked as a question rather than emptying it", () => {
    expect(cleanObjective("Open a bakery in York")).toBe("Open a bakery in York");
    expect(cleanObjective("How do I raise money for my cafe?")).toBe("How do I raise money for my cafe?");
  });
  // @spec QA 2026-12-14 #59 · a cut project's title keeps no stray quote
  it("drops a lone quote mark, and keeps quotes that pair", () => {
    expect(cleanObjective('Start an online shop" selling my handmade candles. I have no company yet.')).toBe("Start an online shop selling my handmade candles. I have no company yet.");
    expect(cleanObjective('Open "The Bean" cafe in York')).toBe('Open "The Bean" cafe in York');
    expect(cleanObjective('He said "hi" and "bye')).toBe('He said "hi" and bye');
    expect(cleanObjective('Start an online shop" selling "Wick & Wax" candles')).toBe('Start an online shop selling "Wick & Wax" candles');
    expect(cleanObjective('"Start an online shop" selling "Wick & Wax candles')).toBe('"Start an online shop" selling Wick & Wax candles');
    expect(cleanObjective("Open “The Bean” cafe” in York")).toBe("Open “The Bean” cafe in York");
  });
  // @spec QA 15 Dec Q15-18 · the goal shown carries none of the Studio's own notes
  it("drops the Studio's notes and the plan nudge, keeps the goal", () => {
    expect(cleanObjective("Open a 40-seat tapas restaurant in Málaga. Turn the whole thing into a project plan with jobs. The member skipped the questions and asked to go with what is usual."))
      .toBe("Open a 40-seat tapas restaurant in Málaga.");
    expect(cleanObjective("A gym app where the member books classes.")).toBe("A gym app where the member books classes.");
    expect(cleanObjective("The member portal for our gym, with class bookings.")).toBe("The member portal for our gym, with class bookings.");
  });
  // @spec QA 16 Dec F · plan R-18: the standard-pieces instruction is not the goal
  it("drops the standard-pieces instruction the model echoed", () => {
    expect(cleanObjective("Open a dog grooming salon in Bristol. Include the standard pieces, each one droppable: company set-up, legal and compliance, branding, the website, accounts and payments, and security."))
      .toBe("Open a dog grooming salon in Bristol.");
    expect(cleanObjective("Grooming pieces for dogs, washed and dried.")).toBe("Grooming pieces for dogs, washed and dried.");
  });
});

// @spec QA 15 Dec Q15-8 · a typed goal, a picked trade, and a picked trade edited
describe("pickedTrade", () => {
  it("keeps a trade only when the member picked that one from the list this turn", () => {
    expect(pickedTrade("online-shop", undefined)).toBe(false); // typed goal: the model named a template, nobody picked it
    expect(pickedTrade("online-shop", "online-shop")).toBe(true); // clicked from the list, sent as is
    expect(pickedTrade("online-shop", "cafe")).toBe(false);
    expect(pickedTrade("online-shop", undefined, ["online-shop"], "Yes, use that template")).toBe(true); // offered as a card in this thread, taken in words
    // @spec QA 16 Dec R-8 · design/45 T1: asking for a plan after the card is not taking the template
    expect(pickedTrade("online-shop", undefined, ["online-shop"], "Yes, turn the whole thing into a project plan with jobs.")).toBe(false);
    expect(pickedTrade("online-shop", undefined, ["online-shop"])).toBe(false);
    for (const no of ["No, don't use that template", "No, don't use that", "Take it slow, plan it from scratch", "Pick the other template"]) expect(pickedTrade("online-shop", undefined, ["online-shop"], no), no).toBe(false);
    for (const yes of ["Go with that one", "Yes, use that template, no changes needed", "Use that template. I'm not sure about the name yet", "No problem, use that template", "Don't hesitate to use that template", "Use that template without changes", "Use the café template"]) expect(pickedTrade("online-shop", undefined, ["online-shop"], yes), yes).toBe(true);
    for (const yes of ["Yes please", "Sounds good."]) {
      expect(pickedTrade("online-shop", undefined, ["online-shop"], yes, ["online-shop"]), `${yes}: the card just shown`).toBe(true);
      expect(pickedTrade("online-shop", undefined, ["online-shop"], yes, []), `${yes}: a card from earlier`).toBe(false);
    }
  });
  it("a trade clicked and then edited is sent as the member's own goal, with no trade", () => {
    const picked = { fill: "Start an online shop", template: "online-shop" };
    expect(tradeToSend(null, "Start an online shop selling candles")).toBeUndefined(); // typed
    expect(tradeToSend(picked, "Start an online shop")).toBe("online-shop"); // clicked, sent as is
    expect(tradeToSend(picked, "Start an online shop selling candles")).toBeUndefined(); // clicked, then edited
  });
});
