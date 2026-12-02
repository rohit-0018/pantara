// @spec client call 2026-11-24 · B3 (46:53): a card on the screen is not announced or restated; the user's live check 2026-11-26.
import { describe, it, expect } from "vitest";
import type { Part } from "@/core/agent/turns";
import { quietCards } from "../loop";

const card = (act: string) => ({ type: "proposal", id: "c", act, tier: "commit", title: "t", lines: [] }) as unknown as Part;
const text = (t: string) => ({ type: "text", text: t }) as Part;

describe("a drawn card is not restated", () => {
  it("drops the paragraphs that only restate the card and keeps what it does not say", () => {
    const parts = [card("studio.decompose"), text("I've drawn the card to break the coffee brand launch into priced jobs, within your £5,000 budget. Confirm it to see the jobs in order. Nothing is posted yet.\n\nThe shop page needs a developer for checkout.")];
    quietCards(parts);
    expect(parts).toEqual([card("studio.decompose"), text("The shop page needs a developer for checkout.")]);
  });

  it("drops the piece's saved line when its price card is right there, and a reply that only restates it", () => {
    const parts = [{ type: "did", act: "studio.makePiece", says: 'Saved "Coffee brand website" for Pantara AI to make; its price in credits comes next.', ok: true } as Part, card("studio.quoteAiWork"), text("Pantara AI will make it once you confirm the credits on the card below. Nothing runs until you confirm.")];
    quietCards(parts);
    expect(parts).toEqual([card("studio.quoteAiWork")]);
  });

  it("drops a press-each-card paragraph beside the cards' own Make all (live Studio QA 2026-12-03)", () => {
    const parts = [card("studio.quoteAiWork"), text("Press the logo card to make it, and the website card after it. Nothing runs until you press each one.\n\nThe logo comes in three directions.")];
    quietCards(parts);
    expect(parts).toEqual([card("studio.quoteAiWork"), text("The logo comes in three directions.")]);
  });

  it("leaves a turn with no card as it is", () => {
    const parts = [text("Nothing is posted yet. Here are three names.")];
    quietCards(parts);
    expect(parts).toEqual([text("Nothing is posted yet. Here are three names.")]);
  });
});
