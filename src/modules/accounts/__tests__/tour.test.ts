// The onboarding tour (the user, 2026-12-01; a journey through the product, 2026-12-03; one the member does, 2026-12-15: "go here, do
// this, do that ... one sample studio creation, asks user to enter something ... skip on each one", then "go to markets, my work, wire
// and projects and finally plan"): the Studio's sections, a first conversation the member drives (pick a goal, type, send), the reply
// followed as it comes, the plan; then the Market, My Work, the Wire, Projects and Plans, each a part with its own skip; each card placed
// beside what it points at; offered on its own only to members who joined in the last two weeks.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { JOURNEY, stopsFor, partOf, beatOf, placeCard, holeFor, wallsFor, SUGGESTIONS, STUDIO_SAY, tourIsDue, TOUR_DAYS, type CheckId } from "../ui/tour/steps";

const DASH = /[–—]|--/;
const by = (id: string) => JOURNEY.find((s) => s.id === id)!;
const ALL = ["/studio", "/market", "/work", "/wire", "/premium"];

describe("the journey", () => {
  it("walks the Studio, then the Market, My Work, the Wire, Projects and Plans, in the user's order", () => {
    expect([...new Set(JOURNEY.map((s) => s.part))]).toEqual(["Studio", "Market", "My Work", "Wire", "Projects", "Plans"]);
    expect(JOURNEY.filter((s) => s.part === "Studio").map((s) => s.id)).toEqual(["side", "house", "templates", "goal", "type", "send", "reply", "plan", "bricks", "open", "plan-phone"]);
    for (const s of JOURNEY) {
      expect(s.at.test(s.go.split("?")[0]!) || !!s.pick, s.id).toBe(true); // its own route reaches it, or a list on to it
      for (const b of [s, ...(s.phases ?? []).map((p) => p.beat)]) {
        expect(b.line.length, s.id).toBeLessThanOrEqual(130);
        expect(`${b.title} ${b.line} ${b.act ?? ""} ${(b.ideas ?? []).join(" ")}`, s.id).not.toMatch(DASH);
      }
    }
  });

  it("asks the member to do each step of the conversation, and knows when it is done", () => {
    expect(by("goal")).toMatchObject({ done: "goal-picked", auto: true });
    expect(by("type")).toMatchObject({ done: "typed", leave: "sent", ideas: SUGGESTIONS });
    expect(by("send")).toMatchObject({ done: "sent", auto: true });
    expect(by("reply")).toMatchObject({ done: "planned", auto: true });
    for (const id of ["plan", "bricks", "open", "plan-phone"]) expect(by(id).only, id).toBe("planned"); // passed over with no plan made
    expect(by("open").at.test("/projects/P-RJAAAAH")).toBe(true); // Open project leaves the Studio and is done there
    expect(by("open").at.test("/projects/new")).toBe(false);
  });

  it("every ask has a way to know it is done, and none of them moves money, posts or accepts", () => {
    const safe: CheckId[] = ["goal-picked", "typed", "sent", "planned", "brick-open", "project-open", "market-typed", "market-grid", "job-open", "work-switched",
      "wire-typed", "wire-following", "project-list-view", "project-folded-open", "plans-six", "plans-investors"];
    for (const s of JOURNEY) if (s.act) expect(safe, s.id).toContain(s.done);
    // the Wire's post is typed, never sent; the plans are looked at, never chosen
    expect(`${by("wi-write").line}`).toContain("Nothing goes out until you press Post");
  });

  it("follows the pages a member opens on the way: a job from the feed, a project from the list", () => {
    expect(by("m-job").at.test("/jobs/J-GNAAACP")).toBe(true);
    expect(by("m-price").pick).toContain('a[href^="/jobs/"]');
    expect(by("p-list").at.test("/projects")).toBe(true);
    expect(by("p-list").at.test("/projects/P-RJAAAAJ")).toBe(false); // opened: done there, not taken back to the list
    for (const id of ["p-head", "p-bricks", "p-more"]) { expect(by(id).at.test("/projects/P-RJAAAAJ"), id).toBe(true); expect(by(id).pick, id).toContain("a.prj-card"); }
  });

  it("follows the reply: thinking, then its questions, then the card to say yes to, a sentence it could not plan, else the member's turn", () => {
    const reply = by("reply");
    const on = (...cs: CheckId[]) => (c: CheckId) => cs.includes(c);
    expect(beatOf(reply, on("busy")).beat.target).toBe("thread");
    expect(beatOf(reply, on("asking")).beat.target).toBe("asks");
    expect(beatOf(reply, on("proposed")).beat.target).toBe("proposal");
    expect(beatOf(reply, on("refused")).beat).toMatchObject({ target: "composer", ideas: SUGGESTIONS }); // could not plan it: try again
    expect(beatOf(reply, on()).beat.target).toBe("composer");
    expect(beatOf(reply, on()).phase).toBe(-1);
  });

  it("keeps only the places this member has, and the stops their screen can show", () => {
    expect(new Set(stopsFor(["/market"]).map((s) => s.part))).toEqual(new Set(["Market"]));
    expect(stopsFor(ALL).map((s) => s.id)).not.toContain("plan-phone");
    const phone = stopsFor(["/studio"], true).filter((s) => s.part === "Studio").map((s) => s.id);
    expect(phone).toEqual(["templates", "goal", "type", "send", "reply", "plan-phone"]);
  });

  it("counts each part on its own, and knows where the next part starts (Skip Market)", () => {
    const stops = stopsFor(ALL);
    const m = stops.findIndex((s) => s.id === "m-search");
    const w = partOf(stops, m);
    expect(w).toMatchObject({ part: "Market", at: 2, of: 6 });
    expect(stops[w.next]!.part).toBe("My Work");
    const last = partOf(stops, stops.length - 1);
    expect(last.part).toBe("Plans");
    expect(last.next).toBe(stops.length); // after the last part: the end
  });

  it("puts ideas in the Studio's own box by the Studio's own event", () => {
    expect(STUDIO_SAY).toBe("pantara:studio-say");
    for (const g of SUGGESTIONS) expect(g.trim().length).toBeGreaterThanOrEqual(3);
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
  it("walls the room round a window that takes presses, leaving only the window open", () => {
    const w = wallsFor({ left: 100, top: 200, width: 300, height: 100 }, vw, vh);
    expect(w).toEqual([
      { left: 0, top: 0, width: vw, height: 200 },
      { left: 0, top: 300, width: vw, height: vh - 300 },
      { left: 0, top: 200, width: 100, height: 100 },
      { left: 400, top: 200, width: vw - 400, height: 100 },
    ]);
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
  it("asks no page to carry anything for it and writes only that it was offered: it reads the page, moves between pages, fills the Studio's box", () => {
    expect(src).not.toMatch(/fetch\(|useActionState|"use server"/);
    expect(src.match(/Action\(/g) ?? []).toEqual(["Action("]); // seeTourAction, the once-per-person mark, and nothing else
    expect(src).toContain("router.push(");
    expect(src).toContain("STUDIO_SAY");
  });
  it("has no dashes in what it says and no welcome line under the welcome (the user, 2026-12-03)", () => {
    const said = [...src.matchAll(/>([^<>{}]{3,})</g)].map((m) => m[1]!).join(" ");
    expect(said).not.toMatch(DASH);
    expect(src).not.toContain("A quick look at where everything is");
  });
});
