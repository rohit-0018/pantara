// The plain-words measure (design/34 cycle 4) behaves: plain text scores high, dense text low; code, links and marks are not words.
import { describe, it, expect } from "vitest";
import { readability, prose } from "../readability";
import { PLAIN_LINE, systemFor } from "../loop";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("how plain an answer reads", () => {
  it("scores plain words high and dense words low", () => {
    const plain = readability("VAT is a tax on what you sell. Most things pay 20%. You add it to your price. You pay it to the tax office.");
    const dense = readability("Value added taxation constitutes a consumption-oriented fiscal instrument whereby registered undertakings levy proportional surcharges, subsequently remitting the differential between output and input liabilities to His Majesty's Revenue and Customs.");
    expect(plain.ease).toBeGreaterThan(70);
    expect(dense.ease).toBeLessThan(20);
    expect(plain.wordsPerSentence).toBeLessThan(8);
  });
  it("leaves code, links, tables and marks out of the words", () => {
    expect(prose("**Bold** see [the guide](https://x.y/z) and `code`\n```\nconst a = 1;\n```\n- one item\n| a | b |")).toBe("Bold see the guide and one item.");
  });
  it("is a rule the Studio reads on every surface", async () => {
    // @spec design/34 cycle 4
    const p = await makePerson(); const co = await makeCompany(p.id);
    const actor = await actorFor(p.id, co.id, "owner");
    expect(systemFor(actor, [])).toContain(PLAIN_LINE);
    expect(systemFor(actor, [], { id: "x", code: "P-X", title: "A project" })).toContain(PLAIN_LINE);
    expect(PLAIN_LINE).toMatch(/recommended/);
  });
});
