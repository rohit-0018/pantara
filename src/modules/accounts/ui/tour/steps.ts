// The tour's words and where its card goes (the user, 2026-12-01: "an onboarding tutorial for new users, very clear and concise, the UI
// should explain what each page is for, skip it or go next step by step"). One stop per place on the rail, in the rail's order
// (ui/nav-places NAV), each with one line on what the page is for; a welcome before them and the way to start after. Kept short on
// purpose: the client finds the platform's text too long.
import type { IconName } from "@/ui/icons";

/** Sent by Help's "Take the tour" (./TourButton) to run the tour again (./Tour). */
export const TOUR_EVENT = "pantara:tour";

export type Stop = { href: string; icon: IconName; title: string; line: string };

/** What each place on the rail is for, in a line. */
export const STOPS: readonly Stop[] = [
  { href: "/", icon: "home", title: "Home", line: "Your day at a glance: what needs you, what came in, and where to start." },
  { href: "/work", icon: "work", title: "My Work", line: "Every job you posted or took, by where it stands, with the next step on each." },
  { href: "/wire", icon: "wire", title: "Wire", line: "Posts from the companies you follow. Share news, ask for help, offer work." },
  { href: "/market", icon: "market", title: "Market", line: "Open jobs to take and companies to hire. Post a job lives here too." },
  { href: "/studio", icon: "bolt", title: "Studio", line: "Say what you need in a sentence. Pantara AI turns it into priced jobs and does some of them itself." },
  { href: "/inbox", icon: "inbox", title: "Inbox", line: "Your conversations with other companies, and the requests waiting on you." },
  { href: "/societies", icon: "people", title: "Societies", line: "Groups of companies around a field or a place. Join one to be found." },
  { href: "/money", icon: "money", title: "Money", line: "What is held, what is coming to you and when it lands, and what you owe." },
  { href: "/premium", icon: "crown", title: "Plans", line: "Your plan and your Pantara AI credits. A bigger plan runs more at once." },
  { href: "/capital", icon: "chart", title: "Capital", line: "Raise money for your company, or back others once you pass the investor check." },
];

/** The stops for the places this member has: a member without a company sees only what opens to them. */
export const stopsFor = (places: readonly string[]) => STOPS.filter((s) => places.includes(s.href));

export type Box = { left: number; top: number; width: number; height: number };
export type Placed = { x: number; y: number; side: "right" | "above" | "middle" };

const EDGE = 12, GAP = 18;
/** v kept between lo and hi; lo wins when the room is too small for both */
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Where the card goes for a target: beside a rail tile (the rail is on the left), above a tab on the phone's bar, or in the middle
 *  when there is nothing on screen to point at (the welcome, the end, a place not on the phone's bar, a folded rail). */
export function placeCard(t: Box | null, vw: number, vh: number, cw: number, ch: number): Placed {
  const middle: Placed = { x: Math.max(EDGE, (vw - cw) / 2), y: Math.max(EDGE, (vh - ch) / 2), side: "middle" };
  if (!t || t.width <= 0 || t.height <= 0) return middle;
  if (t.left + t.width / 2 < vw / 3 && t.left + t.width + GAP + cw <= vw - EDGE) {
    return { x: t.left + t.width + GAP, y: clamp(t.top + t.height / 2 - ch / 2, EDGE, vh - ch - EDGE), side: "right" };
  }
  if (t.top > vh / 2 && t.top - GAP - ch >= EDGE) {
    return { x: clamp(t.left + t.width / 2 - cw / 2, EDGE, vw - cw - EDGE), y: t.top - GAP - ch, side: "above" };
  }
  return middle;
}

/** The tour is offered on its own to a member who finished the joining questions in the last two weeks and has not finished or skipped
 *  it (its cookie), never to the members who were here before it. */
export const TOUR_DAYS = 14;
export function tourIsDue(onboarded: Date | null, cookie: string | undefined, now = Date.now()): boolean {
  if (cookie === "done" || !onboarded) return false;
  return now - onboarded.getTime() < TOUR_DAYS * 86_400_000;
}
