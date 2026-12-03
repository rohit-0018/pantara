// The onboarding tour (the user, 2026-12-01; a journey through the product, 2026-12-03): it starts in the Studio asking what you want to
// build, shows that sentence cut into priced blocks, then the project, Business analytics, Insights, the Market, the Wire, notifications
// and societies, each card placed beside what it points at; offered on its own only to members who joined in the last two weeks.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { JOURNEY, stopsFor, placeCard, holeFor, cutGoal, goalSaid, SUGGESTIONS, tourIsDue, TOUR_DAYS } from "../ui/tour/steps";

const DASH = /[–—]|--/;

describe("the journey", () => {
  it("starts in the Studio asking what you want to build, then cuts it, and goes on through the product in the user's order", () => {
    expect(JOURNEY.map((s) => s.id)).toEqual(["ask", "cut", "project", "analytics", "insights", "market", "wire", "bell", "rooms", "room"]);
    expect(JOURNEY[0]!.ask).toBe(true);
    expect(JOURNEY[1]!.illus).toBe("plan");
    for (const s of JOURNEY) {
      expect(s.at.test(s.go.split("?")[0]!) || !!s.pick, s.id).toBe(true); // its own route reaches it, or a list on to it
      expect(s.line.length, s.id).toBeLessThanOrEqual(130);
      expect(`${s.title} ${s.line}`, s.id).not.toMatch(DASH);
    }
  });

  it("follows a list on to a project or a society, never to making a new one", () => {
    const project = JOURNEY.find((s) => s.id === "project")!;
    expect(project.at.test("/projects/P-RJAAAAH")).toBe(true);
    expect(project.at.test("/projects/new")).toBe(false);
    expect(project.at.test("/projects")).toBe(false);
    expect(JOURNEY.find((s) => s.id === "room")!.pick).toContain(':not([href="/societies/new"])');
  });

  it("keeps only the places this member has; notifications are everyone's", () => {
    expect(stopsFor(["/market"]).map((s) => s.id)).toEqual(["market", "bell"]);
    expect(stopsFor([]).map((s) => s.id)).toEqual(["bell"]);
  });

  it("waits for a goal of a few letters, and every idea is one", () => {
    expect(goalSaid("  ")).toBe(false);
    expect(goalSaid("ab")).toBe(false);
    for (const g of SUGGESTIONS) expect(goalSaid(g)).toBe(true);
  });
});

describe("the sentence cut into blocks, the card's picture", () => {
  it("reads what the words call for, each block once, five at most", () => {
    const b = cutGoal("Launch a token with an audit and a website");
    expect(b.map((x) => x.title)).toEqual(expect.arrayContaining(["Audit the contract", "A website, designed and live", "Launch plan and outreach"]));
    expect(b.length).toBeLessThanOrEqual(5);
    expect(new Set(b.map((x) => x.title)).size).toBe(b.length);
  });
  it("always has some Pantara AI work and some market work, at least three blocks, even for words it does not know", () => {
    for (const g of ["zzz", ...SUGGESTIONS]) {
      const b = cutGoal(g);
      expect(b.length, g).toBeGreaterThanOrEqual(3);
      expect(b.some((x) => x.ai), g).toBe(true);
      expect(b.some((x) => !x.ai), g).toBe(true);
      for (const x of b) expect(`${x.field} ${x.title}`).not.toMatch(DASH);
    }
  });
});

describe("where the card goes", () => {
  const vw = 1440, vh = 900, cw = 400, ch = 300;
  it("sits to the right of a small target on the left, centred on it and kept on screen", () => {
    expect(placeCard({ left: 8, top: 300, width: 60, height: 52 }, vw, vh, cw, ch)).toEqual({ x: 86, y: 300 + 26 - 150, side: "right" });
    expect(placeCard({ left: 8, top: 860, width: 60, height: 52 }, vw, vh, cw, ch).y).toBe(vh - ch - 12);
  });
  it("goes left of a target on the right, under or over a wide one, and into the corner over one that fills the screen", () => {
    expect(placeCard({ left: 1000, top: 200, width: 400, height: 100 }, vw, vh, cw, ch).side).toBe("left");
    expect(placeCard({ left: 100, top: 100, width: 1300, height: 200 }, vw, vh, cw, ch).side).toBe("below");
    expect(placeCard({ left: 100, top: 560, width: 1300, height: 200 }, vw, vh, cw, ch).side).toBe("above");
    expect(placeCard({ left: 372, top: 57, width: 1068, height: 831 }, vw, vh, cw, ch)).toEqual({ x: vw - cw - 24, y: vh - ch - 24, side: "corner" });
  });
  it("docks above the bar on a phone, whatever it points at", () => {
    const p = placeCard({ left: 20, top: 100, width: 350, height: 90 }, 390, 844, 366, 320);
    expect(p).toEqual({ x: 12, y: 844 - 56 - 12 - 320, side: "dock" });
  });
  it("goes to the middle when there is nothing on screen to point at", () => {
    expect(placeCard(null, vw, vh, cw, ch)).toEqual({ x: (vw - cw) / 2, y: (vh - ch) / 2, side: "middle" });
    expect(placeCard({ left: 0, top: 0, width: 0, height: 0 }, vw, vh, cw, ch).side).toBe("middle");
  });
  it("lights a tall target only where it shows, and above a docked card", () => {
    expect(holeFor({ left: 90, top: -200, width: 600, height: 3000 }, vw, vh)).toEqual({ left: 90, top: 6, width: 600, height: vh - 12 });
    expect(holeFor({ left: 20, top: 100, width: 350, height: 600 }, 390, 844, 450).height).toBe(450 - 6 - 100);
  });
});

describe("when the tour offers itself", () => {
  const now = Date.UTC(2026, 11, 1);
  it("to a member who finished joining in the last two weeks", () => {
    expect(tourIsDue(new Date(now - 86_400_000), undefined, now)).toBe(true);
  });
  it("never once finished or skipped, never to a member from before, never before joining is finished", () => {
    expect(tourIsDue(new Date(now - 86_400_000), "done", now)).toBe(false);
    expect(tourIsDue(new Date(now - (TOUR_DAYS + 1) * 86_400_000), undefined, now)).toBe(false);
    expect(tourIsDue(null, undefined, now)).toBe(false);
  });
});

describe("the tour's own page code", () => {
  const src = readFileSync(path.resolve(__dirname, "../ui/tour/Tour.tsx"), "utf8") + readFileSync(path.resolve(__dirname, "../ui/tour/targets.ts"), "utf8");
  it("asks no page to carry anything for it and writes nothing: it reads the page, moves between pages and sends the goal by link", () => {
    expect(src).not.toMatch(/fetch\(|useActionState|"use server"/);
    expect(src).toContain("router.push(");
    expect(src).toContain("/studio?ask=");
  });
  it("has no dashes in what it says and no welcome line under the welcome (the user, 2026-12-03)", () => {
    const said = [...src.matchAll(/>([^<>{}]{3,})</g)].map((m) => m[1]!).join(" ");
    expect(said).not.toMatch(DASH);
    expect(src).not.toContain("A quick look at where everything is");
  });
});
