// The tour's journey and where its card goes (the user, 2026-12-01: "an onboarding tutorial for new users, very clear and concise"; then
// 2026-12-03: "start with the studio, takes you to the studio, then other pages; it should be interactive, prompts you to type what you
// wanna build in the studio, highlights the right hand side of the page and shows what decomposition means, then the project page, what
// it displays there, business analytics, insights, what it means for existing companies, then market, it should be like a journey, then
// last wire, post etc; notifications, join a society, browse a society"). Each stop names the page it lives on, the way to get there and
// what it points at (./targets finds it on the page); the words are kept short on purpose: the client finds the platform's text too long.
import type { IconName } from "@/ui/icons";

/** Sent by Help's "Take the tour" (./TourButton) to run the tour again (./Tour). */
export const TOUR_EVENT = "pantara:tour";

/** What a stop points at; ./targets knows how to find each on its page. */
export type TargetId = "composer" | "studio-side" | "project" | "analytics" | "insights" | "market" | "wire-post" | "bell" | "rooms" | "society";
/** A picture the card draws itself: the typed sentence cut into blocks, or a stand-in for a page with nothing in it yet. */
export type Illus = "plan" | "project" | "chart";

export type Stop = {
  id: string; icon: IconName; title: string; line: string;
  /** the rail place this stop needs (a member without it skips the stop); none: every member */
  place?: string;
  /** the pages the target lives on */
  at: RegExp;
  /** where to go when not there */
  go: string;
  /** on `go`, the first link to follow on to the page itself (a project, a society) */
  pick?: string;
  target: TargetId;
  /** the typed goal is asked for here, and Next waits for it */
  ask?: boolean;
  /** drawn in the card: always (plan), or only when the page has nothing to point at yet */
  illus?: Illus; illusAlways?: boolean;
};

export const JOURNEY: readonly Stop[] = [
  { id: "ask", icon: "bolt", place: "/studio", at: /^\/studio\/?$/, go: "/studio?new=1", target: "composer", ask: true,
    title: "What do you want to build?", line: "Say it the way you would to a person. One sentence is enough." },
  { id: "cut", icon: "bolt", place: "/studio", at: /^\/studio\/?$/, go: "/studio?new=1", target: "studio-side", illus: "plan", illusAlways: true,
    title: "It comes back as a plan", line: "The Studio cuts your sentence into blocks. Each block is a priced job: Pantara AI makes some itself, people do the rest." },
  { id: "project", icon: "folder", place: "/studio", at: /^\/projects\/(?!new)[^/]+/, go: "/projects", pick: 'main a[href^="/projects/"]:not([href="/projects/new"])', target: "project", illus: "project",
    title: "Your project", line: "Every block in one place: who holds each job, what is done, what it costs and what comes next." },
  { id: "analytics", icon: "chart", place: "/studio", at: /^\/studio\/analytics\/?$/, go: "/studio/analytics", target: "analytics", illus: "chart",
    title: "Business analytics", line: "Read a project: spend by field, progress and prices against typical. A company that already runs sees where money and time go." },
  { id: "insights", icon: "eye", place: "/studio", at: /^\/studio\/insights\/?$/, go: "/studio/insights", target: "insights", illus: "chart",
    title: "Insights", line: "What to do next, read from your jobs and the market, and sent back to the Studio as work." },
  { id: "market", icon: "market", place: "/market", at: /^\/market\/?$/, go: "/market", target: "market",
    title: "The Market", line: "Open jobs, priced up front. Take one or post your own. The money is held until both sides tick it done." },
  { id: "wire", icon: "wire", place: "/wire", at: /^\/wire\/?$/, go: "/wire", target: "wire-post",
    title: "Post on the Wire", line: "Share news, ask for help or offer work. The companies that follow you see it." },
  { id: "bell", icon: "bell", at: /^\//, go: "/wire", target: "bell",
    title: "Notifications", line: "Offers, messages and money moving, in one place. The number is what is new." },
  { id: "rooms", icon: "people", place: "/societies", at: /^\/societies\/?$/, go: "/societies", target: "rooms",
    title: "Join a society", line: "Rooms of companies in one line of work. Open one and ask at its door to come in." },
  { id: "room", icon: "people", place: "/societies", at: /^\/societies\/(?!new)[^/]+/, go: "/societies", pick: 'main a[href^="/societies/"]:not([href="/societies/new"])', target: "society",
    title: "Inside a society", line: "Jobs posted here are seen by its members only. Talk to the room and see who is in it." },
];

/** The stops for the places this member has: a member without a company sees only what opens to them. */
export const stopsFor = (places: readonly string[]) => JOURNEY.filter((s) => !s.place || places.includes(s.place));

/** Ideas to start from, one tap fills the box. */
export const SUGGESTIONS = ["Open a coffee shop in Leeds", "Launch a token with an audit", "An app for booking classes"] as const;
/** The goal is said: a few letters, not only spaces. */
export const goalSaid = (g: string) => g.trim().length >= 3;

export type Block = { field: string; title: string; ai: boolean; price: string };
// what a sentence's words call for, in the order they are tried: the card shows how the Studio thinks, not the Studio's own answer
const CALLS: [RegExp, Block[]][] = [
  [/\b(site|website|landing|page|online)\b/i, [{ field: "Front End", title: "A website, designed and live", ai: true, price: "35 credits" }]],
  [/\b(app|apps|mobile|booking|bookings)\b/i, [{ field: "Front End", title: "Clickable app screens", ai: true, price: "30 credits" }, { field: "Front End", title: "The app, built and shipped", ai: false, price: "£4,800" }]],
  [/\b(brand|logo|name|shop|cafe|coffee|bakery|restaurant|store|studio)\b/i, [{ field: "Design", title: "Logo and brand guide", ai: true, price: "25 credits" }]],
  [/\b(token|coin|contract|crypto|chain|wallet|defi|nft)\b/i, [{ field: "Security & Audit", title: "Audit the contract", ai: false, price: "£6,500" }, { field: "Mechanism", title: "Token supply model", ai: true, price: "40 credits" }]],
  [/\b(raise|invest|investors|fund|funding|seed)\b/i, [{ field: "Raising capital", title: "Pitch deck", ai: true, price: "30 credits" }]],
  [/\b(open|start|company|business|shop|cafe|coffee|restaurant)\b/i, [{ field: "Legal", title: "Terms and privacy policy", ai: true, price: "15 credits" }]],
  [/\b(launch|market|marketing|grow|customers|users|sell|class|classes)\b/i, [{ field: "Growth", title: "Launch plan and outreach", ai: false, price: "£900" }]],
];
const FILL: Block[] = [
  { field: "Research", title: "Who else does it, and for how much", ai: true, price: "20 credits" },
  { field: "Growth", title: "Launch plan and outreach", ai: false, price: "£900" },
  { field: "Design", title: "Logo and brand guide", ai: true, price: "25 credits" },
];
/** A sentence cut into blocks for the card's picture: what its words call for, then the usual first jobs, five at most, each once, and
 *  always both kinds, some Pantara AI makes and some people do (the point of the picture). */
export function cutGoal(goal: string, max = 5): Block[] {
  const out: Block[] = [];
  const add = (b: Block) => { if (out.length < max && !out.some((x) => x.title === b.title)) out.push(b); };
  for (const [re, blocks] of CALLS) if (re.test(goal)) blocks.forEach(add);
  for (const b of FILL) if (out.length < 3) add(b);
  for (const ai of [true, false]) {
    if (out.some((x) => x.ai === ai)) continue;
    const b = FILL.find((x) => x.ai === ai && !out.some((y) => y.title === x.title))!;
    if (out.length >= max) out.pop();
    out.push(b);
  }
  return out;
}

export type Box = { left: number; top: number; width: number; height: number };
export type Side = "right" | "left" | "below" | "above" | "corner" | "middle" | "dock";
export type Placed = { x: number; y: number; side: Side };

const EDGE = 12, GAP = 18;
/** The phone's bar along the foot of the screen, which the docked card sits above. */
export const PHONE = 768, BAR = 56;
/** v kept between lo and hi; lo wins when the room is too small for both */
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Where the card goes for a target: on a phone docked above the bar; else beside it (right, then left), under it, over it, or, when the
 *  target fills the screen, in the lower right corner over it; in the middle when there is nothing to point at. */
export function placeCard(t: Box | null, vw: number, vh: number, cw: number, ch: number): Placed {
  if (vw < PHONE) return { x: EDGE, y: Math.max(EDGE, vh - BAR - EDGE - ch), side: "dock" };
  if (!t || t.width <= 0 || t.height <= 0) return { x: Math.max(EDGE, (vw - cw) / 2), y: Math.max(EDGE, (vh - ch) / 2), side: "middle" };
  const midY = clamp(t.top + t.height / 2 - ch / 2, EDGE, vh - ch - EDGE);
  const midX = clamp(t.left + t.width / 2 - cw / 2, EDGE, vw - cw - EDGE);
  if (t.left + t.width + GAP + cw <= vw - EDGE) return { x: t.left + t.width + GAP, y: midY, side: "right" };
  if (t.left - GAP - cw >= EDGE) return { x: t.left - GAP - cw, y: midY, side: "left" };
  if (t.top + t.height + GAP + ch <= vh - EDGE) return { x: midX, y: t.top + t.height + GAP, side: "below" };
  if (t.top - GAP - ch >= EDGE) return { x: midX, y: t.top - GAP - ch, side: "above" };
  return { x: vw - cw - EDGE * 2, y: vh - ch - EDGE * 2, side: "corner" };
}

/** The window round a target, kept on screen (a tall list is lit only where it shows) and, on a phone, above the docked card. */
export function holeFor(t: Box, vw: number, vh: number, bottom = vh): Box {
  const left = Math.max(EDGE / 2, t.left), top = Math.max(EDGE / 2, t.top);
  const right = Math.min(vw - EDGE / 2, t.left + t.width), foot = Math.min(bottom - EDGE / 2, t.top + t.height);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, foot - top) };
}

/** The tour is offered on its own to a member who finished the joining questions in the last two weeks and has not finished or skipped
 *  it (its cookie), never to the members who were here before it. */
export const TOUR_DAYS = 14;
export function tourIsDue(onboarded: Date | null, cookie: string | undefined, now = Date.now()): boolean {
  if (cookie === "done" || !onboarded) return false;
  return now - onboarded.getTime() < TOUR_DAYS * 86_400_000;
}
