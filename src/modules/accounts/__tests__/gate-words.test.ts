import { describe, it, expect } from "vitest";
import { gateLead } from "../gate-words";

describe("the sign-in gate's words", () => {
  it("names the destination, says what signing in gives there, and never names an operator screen", () => {
    // @spec §Signed out · 6, 7 (walkthrough B13: gates said only where, not what; /ops named "Operator overview" to a stranger)
    expect(gateLead("/inbox")).toBe("Sign in to open Inbox; you land there straight after. There you can open a room and write, and answer a request, invitation, offer or delivery from its card.");
    expect(gateLead("/jobs/J-CPAAAAQ")).toMatch(/^Sign in to open the job J-CPAAAAQ; you land there straight after\. There you can apply, counter-offer or invite/);
    expect(gateLead("/ops")).toBe("Sign in to open that page; you land there straight after.");
    expect(gateLead("/ops/faults")).not.toMatch(/Faults|Operator/);
    expect(gateLead("/verify")).toBe("Sign in to confirm your email.");
  });
});
