// @spec QA 2026-12-10 #5 · Stop before any words: the turn says what a reload says, with Retry, at once
import { describe, it, expect } from "vitest";
import { stoppedTurn, STOPPED_EARLY } from "../ui/Failed";
import { latestPair } from "../ui/retry";
import type { ChatTurn } from "../ui/TurnParts";

const mine: ChatTurn = { id: "m", role: "member", body: "plan a bakery", parts: [] };

describe("a turn the member stopped", () => {
  it("with no words yet reads as the server's own line, and is the newest pair Retry asks again", () => {
    const t = stoppedTurn({ id: "r", role: "assistant", body: "", parts: [], live: false });
    expect(t.parts).toEqual([{ type: "text", text: STOPPED_EARLY }]);
    expect(t.end).toBeUndefined();
    expect(latestPair([mine, t])?.reply.id).toBe("r");
  });
  it("with words already shown keeps them and says Stopped", () => {
    const t = stoppedTurn({ id: "r", role: "assistant", body: "", parts: [{ type: "text", text: "A bakery needs" }], live: false });
    expect(t.parts).toEqual([{ type: "text", text: "A bakery needs" }]);
    expect(t.end).toBe("stopped");
  });
});
