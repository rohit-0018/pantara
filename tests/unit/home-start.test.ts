// What Home tells a company that is just starting (Kirill 2026-11-27: "imagine a new user comes on and gets onboarded: what info would be
// useful for them to see"): the steps in a short line each, and the work in its own fields with the Market's address for exactly those jobs.
import { describe, it, expect } from "vitest";
import { firstSteps, inFieldsOf } from "@/app/(member)/(home)/start";

const none = { identity: null, description: false, location: false, fields: false } as const;

describe("Home's first steps", () => {
  it("say each step in a short line, and leave the first job to the Getting around card when it shows", () => {
    const steps = firstSteps(none, { onboarded: false, verified: true, solo: false, canPost: true, gettingAround: true });
    expect(steps.map((s) => s.what)).toEqual(["Finish getting started", "Confirm your email", "Get your identity checked", "Fill in the company's record"]);
    for (const s of steps) expect(s.why.split(" ").length).toBeLessThanOrEqual(14);
    expect(steps[3]!.why).toBe("Add a description, where you are, your fields. Each adds 5 to your score.");
    const alone = firstSteps({ ...none, identity: "started" }, { onboarded: true, verified: true, solo: true, canPost: false, gettingAround: false });
    expect(alone.at(-1)).toMatchObject({ what: "Post or take a first job", href: "/market", act: "Find work" }); // a viewer is sent to find work, never to post
    expect(alone.find((s) => s.what === "Get your identity checked")!.why).toBe("Under review. You hear by email.");
  });
});

describe("the work in a company's fields", () => {
  const fields = [{ id: "FE", name: "Front End", hue_solid: "#7c3aed" }, { id: "CP", name: "Capital", hue_solid: "#c79a18" }, { id: "DS", name: "Design", hue_solid: "#ff9159" }];
  it("counts the Market's open jobs in its worked, wanted and joining sectors once each, leaves Capital to its tab, and opens on those fields", () => {
    const f = inFieldsOf(fields, ["FE", "FE", "CP", "DS", "XX"], new Map([["FE", 3], ["CP", 5], ["DS", 0]]));
    expect(f).toMatchObject({ picked: true, n: 3, href: "/market?field=FE" });
    expect(f.parts.map((p) => p.id)).toEqual(["FE"]);
    expect(inFieldsOf(fields, ["CP"], new Map([["CP", 5]]))).toMatchObject({ picked: false, n: 0 });
  });
});
