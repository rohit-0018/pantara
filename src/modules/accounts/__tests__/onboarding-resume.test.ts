// /start with no step opens the first question still unanswered (pantara1 onboarding: "leave now and you come back"); a skip is not an answer.
import { describe, it, expect } from "vitest";
import { answered, resumeAt, stepsFor, READS, STEPS, important } from "../onboarding";

const empty = { intents: [], intent_note: null, sectors: [], subsectors: [], need_note: null, fund_stages: [], fund_industries: [], min_job_minor: null, accept_kinds: [], cheque_band: null };

describe("onboarding resume", () => {
  const steps = stepsFor(true);
  it("starts at the required question for somebody who answered nothing, and it stays important until answered (Rohit 2026-10-24)", () => {
    expect(resumeAt(steps, answered(null, false))).toBe("who");
    expect(important(answered({ ...empty, intents: ["do"] }, false))).toBe(true);
    expect(important(answered(null, true))).toBe(false);
  });
  it("goes on from where the answers stop, and skipped questions come back", () => {
    expect(resumeAt(steps, answered({ ...empty, intents: ["do"] }, false))).toBe("who");
    expect(resumeAt(steps, answered(null, true))).toBe("intent");
    expect(resumeAt(steps, answered({ ...empty, intents: ["do"] }, true))).toBe("sectors");
    expect(resumeAt(steps, answered({ ...empty, intent_note: "audits", min_job_minor: 50000n }, true))).toBe("sectors"); // sectors skipped
    expect(resumeAt(steps, answered({ ...empty, intents: ["fund"], fund_industries: ["finance"], fund_stages: ["Seed"], cheque_band: "x" }, true))).toBe("links"); // links come before the count (item 80.5)
    expect(resumeAt(steps, answered({ ...empty, intents: ["fund"], fund_industries: ["finance"], fund_stages: ["Seed"], cheque_band: "x" }, true, true))).toBe("done");
  });
  it("names a reader for every step", () => {
    for (const s of STEPS) expect(READS[s.id].length).toBeGreaterThan(0);
  });
});
