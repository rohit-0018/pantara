// The onboarding tour (the user, 2026-12-01): one stop per rail place with a line on what it is for, the card placed beside what it points
// at, and offered on its own only to members who joined in the last two weeks and have not finished or skipped it.
import { describe, it, expect } from "vitest";
import { STOPS, stopsFor, placeCard, tourIsDue, TOUR_DAYS } from "../ui/tour/steps";
import { NAV } from "@/ui/nav-places";

const DASH = /[–—]|--/;

describe("the tour's stops", () => {
  it("has one stop for every place on the rail, in the rail's order, each a short line with no dashes", () => {
    expect(STOPS.map((s) => s.href)).toEqual(NAV.map((p) => p.href));
    for (const s of STOPS) {
      expect(s.line.length, s.title).toBeLessThanOrEqual(110);
      expect(s.line, s.title).not.toMatch(DASH);
      expect(s.title).toBe(NAV.find((p) => p.href === s.href)!.label);
    }
  });

  it("keeps only the places this member has", () => {
    expect(stopsFor(["/", "/market"]).map((s) => s.title)).toEqual(["Home", "Market"]);
  });
});

describe("where the card goes", () => {
  const vw = 1440, vh = 900, cw = 360, ch = 240;
  it("sits to the right of a rail tile, centred on it and kept on screen", () => {
    const p = placeCard({ left: 8, top: 300, width: 60, height: 52 }, vw, vh, cw, ch);
    expect(p).toEqual({ x: 86, y: 300 + 26 - 120, side: "right" });
    expect(placeCard({ left: 8, top: 860, width: 60, height: 52 }, vw, vh, cw, ch).y).toBe(vh - ch - 12);
    expect(placeCard({ left: 8, top: 2, width: 60, height: 40 }, vw, vh, cw, ch).y).toBe(12);
  });

  it("sits above a tab on the phone's bar, kept inside the screen", () => {
    const p = placeCard({ left: 300, top: 790, width: 60, height: 52 }, 390, 844, 366, ch);
    expect(p.side).toBe("above");
    expect(p.x).toBe(12);
    expect(p.y).toBe(790 - 18 - ch);
  });

  it("goes to the middle when there is nothing on screen to point at", () => {
    expect(placeCard(null, vw, vh, cw, ch)).toEqual({ x: (vw - cw) / 2, y: (vh - ch) / 2, side: "middle" });
    expect(placeCard({ left: 0, top: 0, width: 0, height: 0 }, vw, vh, cw, ch).side).toBe("middle");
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
