// @spec QA 2026-12-10 #7 · a pressed Skip or "Build mine from scratch" is never offered again by a read that does not hold its answer yet
import { describe, it, expect } from "vitest";
import { memberCount, sentCount } from "../ui/retry";

const t = (id: string, role: "member" | "assistant") => ({ id, role });
const asked = [t("m1", "member"), t("a1", "assistant")]; // the reply that asks, with Skip and Build mine from scratch

describe("a choice pressed in the thread", () => {
  it("stays spent while the page read back lacks the member's answer, and comes back once a new ask follows it", () => {
    const sentTo = sentCount(asked, null);
    expect(sentTo).toBe(2);
    expect(memberCount(asked) < sentTo).toBe(true); // the refresh that still ends on the ask: no copy of the choice is live
    expect(memberCount([...asked, t("m2", "member"), t("a2", "assistant")]) < sentTo).toBe(false);
  });
  it("counts a Retry and an Edit from where they send again", () => {
    expect(sentCount([...asked, t("m2", "member"), t("a2", "assistant")], true)).toBe(2);
    expect(sentCount([...asked, t("m2", "member"), t("a2", "assistant")], "m2")).toBe(2);
    expect(sentCount([...asked, t("m2", "member"), t("a2", "assistant")], "m1")).toBe(1);
  });
});
