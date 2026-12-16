// @spec QA 15 Dec L-P1 · design/04 job states: "Where it sits" with nothing before it says what is true in each
import { describe, it, expect } from "vitest";
import { nothingFirstLine } from "../ui/job/sits-line";

describe("Where it sits, nothing first (L-P1)", () => {
  it("only an open job is said to be takeable; every other state says where it is", () => {
    const states = ["draft", "open", "accepted", "delivered", "confirmed", "paid", "withdrawn", "expired", "handed_back", "disputed"];
    const lines = states.map(nothingFirstLine);
    expect(lines.filter((l) => l.includes("can be taken the moment"))).toEqual(["It can be taken the moment somebody wants it."]);
    expect(nothingFirstLine("accepted")).toBe("Nothing held it up: it is taken and the work is under way.");
    expect(nothingFirstLine("paid")).toBe("Nothing held it up: the work is done and paid.");
    expect(new Set(lines).size).toBe(states.length);
    expect(nothingFirstLine("something new")).toBe("Nothing comes before it.");
  });
});
