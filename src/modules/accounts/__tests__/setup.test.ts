import { describe, it, expect } from "vitest";
import { setupSteps, initialsOf } from "../setup";

const base = { verified: true, hasPassword: true, logins: [], twoFactor: false, workCard: true, personChecked: false, company: { solo: false, checked: true } };

describe("the Settings band's setup steps", () => {
  it("lists what is done and what is left, each with the place that does it", () => {
    const s = setupSteps(base);
    expect(s.map((x) => [x.key, x.done])).toEqual([["signin", true], ["2fa", false], ["card", true], ["person", false], ["entity", true]]);
    expect(s.find((x) => x.key === "2fa")).toMatchObject({ act: "Turn on", href: "/settings#security" });
  });
  it("an unconfirmed email comes first; a provider login counts as a way in; Just me has no company check", () => {
    const s = setupSteps({ ...base, verified: false, hasPassword: false, logins: ["Google"], company: { solo: true, checked: false } });
    expect(s[0]).toMatchObject({ key: "email", done: false, href: "/verify" });
    expect(s.find((x) => x.key === "signin")).toMatchObject({ label: "Signing in with Google", done: true });
    expect(s.some((x) => x.key === "entity")).toBe(false);
    expect(setupSteps({ ...base, company: null }).some((x) => x.key === "entity")).toBe(false);
  });
});

describe("a person's initials", () => {
  it("takes two words, skips marks, and falls back to the address", () => {
    expect(initialsOf("Ada Okafor", "a@x")).toBe("AO");
    expect(initialsOf("  élise  de la Cour ", "a@x")).toBe("ÉD");
    expect(initialsOf("Operator", "rohit@x")).toBe("O");
    expect(initialsOf(null, "rohit@x")).toBe("R");
    expect(initialsOf("— (", "zed@x")).toBe("Z");
  });
});
