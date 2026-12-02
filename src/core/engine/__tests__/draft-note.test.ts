// @spec client 2026-11-29 · honest AI outputs: each piece says what it is and what turns it into the real thing
import { describe, it, expect } from "vitest";
import { draftNote } from "../draft-note";

describe("what a piece is", () => {
  it("says a website preview is not live and a drawn brand is a first draft", () => {
    expect(draftNote("site")).toMatch(/not a live site/);
    expect(draftNote("site")).toMatch(/code workspace/);
    expect(draftNote("visual")).toMatch(/first draft/);
    expect(draftNote("text")).toMatch(/check the facts/);
    expect(draftNote("picture")).toMatch(/check it before you publish/);
  });
  it("says nothing for a form it does not know", () => { expect(draftNote("office")).toBeNull(); });
});
