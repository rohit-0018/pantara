// The tour's journey and where its card goes (the user, 2026-12-01: "an onboarding tutorial for new users, very clear and concise"; then
// 2026-12-03: a journey that starts in the Studio; then 2026-12-15: "it shouldn't just explain what each page does, it should be
// interactive, go here, do this, do that; start from the studio page, what each section does, then one sample studio creation, asks the
// user to enter something, then as it progresses explain each, skip on each one", and once the Studio was right: "continue for other
// pages as well, once studio is done, go to markets, my work, wire and projects and finally plan"). So the journey runs in parts, one a
// page: the Studio (its sections, then a real first conversation driven by the member, the reply followed as it comes, then the plan),
// the Market (a job opened), My Work, the Wire, Projects (one opened) and Plans. Each stop names its page, what it points at
// (./targets finds it) and, where the member does something, what done looks like (./targets checks it). Nothing the member is asked to
// do moves money, posts or accepts: switching a view, opening something, typing without sending (the Studio's message is the one send).
// The words are kept short: the client finds the platform's text too long.
import type { IconName } from "@/ui/icons";

/** Sent by Help's "Take the tour" (./TourButton) to run the tour again (./Tour). */
export const TOUR_EVENT = "pantara:tour";
/** The Studio's own event that puts words in its box (agent/ui/AskAbout STUDIO_SAY; its string, as a module never imports another). */
export const STUDIO_SAY = "pantara:studio-say";

/** What a stop points at; ./targets knows how to find each on its page. */
export type TargetId = "studio-side" | "house" | "templates" | "goal" | "composer" | "send" | "thread" | "asks" | "proposal" | "canvas-head" | "bricks" | "open-project" | "plan-button"
  | "market-wall" | "market-search" | "market-inside" | "market-view" | "market-job" | "job-price"
  | "work-side" | "work-map" | "work-bands"
  | "wire-post" | "wire-compose" | "wire-lens"
  | "projects-list" | "project-head" | "project-bricks" | "project-more"
  | "plans-cards" | "plans-pay" | "plans-for" | "plans-credits";
/** A state of the page the tour waits for; ./targets reads each. */
export type CheckId = "fresh" | "goal-picked" | "typed" | "sent" | "busy" | "asking" | "proposed" | "refused" | "planned" | "brick-open" | "project-open"
  | "market-typed" | "market-grid" | "job-open" | "work-switched" | "work-mapped" | "wire-posts" | "wire-composer" | "wire-typed" | "wire-following"
  | "has-projects" | "project-list-view" | "project-folded-open" | "plans-six" | "plans-investors" | "plans-both";

/** What the card says and lights. `act` is what the member is asked to do (ticked once the stop's `done` holds); `ideas` fill the box
 *  the stop lights with one tap (./targets fillIdea). */
export type Beat = { title: string; line: string; target: TargetId; act?: string; ideas?: readonly string[];
  /** the control the member is asked to press, given the focus (else the first one in what is lit) */ press?: string };

/** The tour's parts, one a page, each with its own bar and its own skip. */
export type Part = "Studio" | "Market" | "My Work" | "Wire" | "Projects" | "Plans";

export type Stop = Beat & {
  id: string; icon: IconName; part: Part;
  /** the rail place this stop needs (a member without it skips the stop); none: every member */
  place?: string;
  /** the pages the target lives on */
  at: RegExp;
  /** where to go when not there, or when the page is not as `needs` says */
  go: string;
  /** on `go`, the first link to follow on to the page itself (a project) */
  pick?: string;
  /** the page must be in this state too (an empty Studio): `go` once when it is not */
  needs?: CheckId;
  /** only on a wide screen (its target is folded away on a phone), or only on a phone */
  screen?: "wide" | "phone";
  /** passed over when this does not hold once its page is there (a stop about the plan when the member skipped making one, a list with
   *  nothing in it yet) */
  only?: CheckId;
  /** the member's part is done when this holds: ticked, and with `auto` the tour goes on by itself */
  done?: CheckId; auto?: boolean;
  /** when this holds the member is already past this stop (they sent with Enter while asked to type): go on */
  leave?: CheckId;
  /** what the card says follows the page: the first phase whose check holds, else the stop's own words */
  phases?: readonly { when: CheckId; beat: Beat }[];
};

/** Ideas to start from, one tap puts them in the Studio's box: kinds of work the Studio breaks down even without a model (the rules
 *  engine matches words against its kinds of work, the starter ones left out: "Open a coffee shop", "Launch a Telegram mini app" and
 *  "Renovate a property for short lets" came back "not done" there; each of these made a plan of 5 or 6 jobs, tried 2026-12-16) */
export const SUGGESTIONS = ["Build a swimming pool in the backyard", "Publish a research report on our market", "Review our codebase and ship it to production"] as const; // not crypto: shown to everyone (QA 15 Dec L8)

const STUDIO = /^\/studio\/?$/;
const NEW = "/studio?new=1";
const A_PROJECT = /^\/projects\/(?!new)[^/]+/;
const FIRST_PROJECT = 'main a.prj-card[href^="/projects/"]';
type Own = Omit<Stop, "part" | "place" | "at" | "go"> & Partial<Pick<Stop, "at" | "go">>;
const studio = (s: Own): Stop => ({ part: "Studio", place: "/studio", at: STUDIO, go: NEW, ...s });
const market = (s: Own): Stop => ({ part: "Market", place: "/market", at: /^\/market\/?$/, go: "/market", ...s });
const work = (s: Own): Stop => ({ part: "My Work", place: "/work", at: /^\/work\/?$/, go: "/work", ...s });
const wire = (s: Own): Stop => ({ part: "Wire", place: "/wire", at: /^\/wire\/?$/, go: "/wire", ...s });
// Projects live in the Studio (no rail tile of their own); Plans is the rail's /premium
const projects = (s: Own): Stop => ({ part: "Projects", place: "/studio", at: A_PROJECT, go: "/projects", pick: FIRST_PROJECT, ...s });
const plans = (s: Own): Stop => ({ part: "Plans", place: "/premium", at: /^\/premium\/?$/, go: "/premium", ...s });

export const JOURNEY: readonly Stop[] = [
  // the empty Studio, section by section
  studio({ id: "side", icon: "ask", needs: "fresh", screen: "wide", target: "studio-side",
    title: "Your work, on the left", line: "Every conversation and project you start is kept here. Search finds any of them." }),
  studio({ id: "house", icon: "chart", needs: "fresh", screen: "wide", target: "house",
    title: "Insights and Analytics", line: "How a project is doing, where the money goes and what to do next." }),
  studio({ id: "templates", icon: "all", needs: "fresh", target: "templates",
    title: "Start from a template", line: "Ready plans for common goals. Pick one, answer a few questions and it is yours." }),
  studio({ id: "goal", icon: "sprout", needs: "fresh", target: "goal", act: "Pick one", done: "goal-picked", auto: true,
    title: "What are you doing?", line: "Founding or growing. The plan starts from it." }),
  // one conversation, the member's own
  studio({ id: "type", icon: "pencil", target: "composer", act: "Type what you want to build", done: "typed", leave: "sent", ideas: SUGGESTIONS,
    title: "Say what you want to build", line: "In your own words, one sentence is enough. Attach a file or use the mic if you like." }),
  studio({ id: "send", icon: "arrow", target: "send", act: "Press send", done: "sent", auto: true,
    title: "Send it", line: "Enter sends too. A message costs a few credits." }),
  studio({ id: "reply", icon: "bolt", only: "sent", target: "composer", done: "planned", auto: true, ideas: ["Make the plan"], act: "Reply, or ask for the plan",
    title: "Keep it going", line: "Answer in your own words. Ask for the plan when you are ready.",
    phases: [
      { when: "busy", beat: { target: "thread", title: "The Studio is on it", line: "It reads your goal and works out the jobs. Words appear as it writes them." } },
      { when: "asking", beat: { target: "asks", act: "Answer and send", title: "A few questions first", line: "Answers make the plan fit. Pick one for each, then Send. Or skip them." } },
      { when: "proposed", beat: { target: "proposal", act: "Say yes on the card", title: "Say yes to the plan", line: "The Studio asks before it does anything. Yes makes the plan; Not now keeps talking." } },
      { when: "refused", beat: { target: "composer", act: "Send another sentence", ideas: SUGGESTIONS, title: "Try it another way", line: "The Studio could not plan that one. Say it in other words, or pick an idea." } },
    ] }),
  // the plan it made
  studio({ id: "plan", icon: "doc", screen: "wide", only: "planned", target: "canvas-head",
    title: "Your plan", line: "The goal, what it costs and how long it takes, at the top." }),
  studio({ id: "bricks", icon: "work", screen: "wide", only: "planned", target: "bricks", act: "Open a block", done: "brick-open", auto: true,
    title: "Every block is a job", line: "Pantara AI makes some, people on the market do the rest. Open one to see its price and who does it." }),
  studio({ id: "open", icon: "folder", at: /^\/(studio\/?$|projects\/(?!new))/, screen: "wide", only: "planned", target: "open-project", act: "Press Open project", done: "project-open", auto: true,
    title: "Make it a project", line: "Every job tracked in one place. Nothing is posted until you say so." }),
  studio({ id: "plan-phone", icon: "doc", screen: "phone", only: "planned", target: "plan-button",
    title: "Your plan", line: "Open it to see every job, its price and who does it. Open it as a project from there." }),

  // the Market: the feed, a search, its other pages, the grid, then a job opened
  market({ id: "m-feed", icon: "market", target: "market-wall",
    title: "The Market", line: "Open jobs from companies, priced up front. The money is held until both sides tick the job done." }),
  market({ id: "m-search", icon: "search", target: "market-search", act: "Type what you do", done: "market-typed", ideas: ["Design", "Audit", "Front end"],
    title: "Find work", line: "Search by what you do. Enter shows what matches." }),
  market({ id: "m-inside", icon: "all", target: "market-inside",
    title: "Saved, companies, shortlist", line: "Jobs you saved, companies to hire and the ones you have in mind." }),
  market({ id: "m-view", icon: "expand", target: "market-view", press: 'a[href*="view=grid"]', act: "Switch to Grid", done: "market-grid", auto: true,
    title: "Feed or grid", line: "Read jobs one under another, or see more at once." }),
  market({ id: "m-job", icon: "work", at: /^\/(market\/?$|jobs\/(?!new)[^/]+$)/, target: "market-job", act: "Open a job", done: "job-open", auto: true,
    title: "Open a job", line: "Everything about it is on one page: what it is, what counts as done and who posted it." }),
  // the job the member opened, or, when they skipped opening one, the first on the feed
  market({ id: "m-price", icon: "money", at: /^\/jobs\/(?!new)[^/]+$/, pick: '[data-market-wall] article a[href^="/jobs/"]', target: "job-price",
    title: "The price and the next move", line: "What it pays and how. Take it as it is, or offer different terms." }),

  // My Work: both sides of it, where it stands, what is due
  work({ id: "w-side", icon: "work", target: "work-side", press: 'a[href="/work?side=issued"]', act: "Switch side", done: "work-switched", auto: true,
    title: "Your work, both ways", line: "Jobs you are doing for others, and jobs you are waiting on from others." }),
  work({ id: "w-map", icon: "chart", only: "work-mapped", target: "work-map",
    title: "Where it stands", line: "Every job by stage. Tap a stage to see only those." }),
  work({ id: "w-bands", icon: "check", target: "work-bands",
    title: "What is due", line: "Late first, then this week, then later. Money owed sits here too." }),

  // the Wire: a post, writing one, whose posts you see
  wire({ id: "wi-post", icon: "wire", only: "wire-posts", target: "wire-post",
    title: "The Wire", line: "News, asks and offers from companies. Like a post, reply, or make an offer on it." }),
  wire({ id: "wi-write", icon: "pencil", only: "wire-composer", target: "wire-compose", act: "Write something", done: "wire-typed",
    ideas: ["Looking for a designer for a two week job", "We just shipped our new site"],
    title: "Say something", line: "Share news, ask for help or offer work. Nothing goes out until you press Post." }),
  wire({ id: "wi-lens", icon: "eye", target: "wire-lens", press: 'a[href="/wire?lens=following"]', act: "Switch to Following", done: "wire-following", auto: true,
    title: "Whose posts you see", line: "Everything, the companies you follow, or picked for you." }),

  // Projects: the list, one opened, its bricks, the rest of it folded
  projects({ id: "p-list", icon: "folder", at: /^\/projects\/?$/, pick: undefined, only: "has-projects", target: "projects-list", act: "Open a project", done: "project-open", auto: true,
    title: "Your projects", line: "Every project with its progress, what is live and what it is worth." }),
  projects({ id: "p-head", icon: "folder", target: "project-head",
    title: "A project", line: "Its name, its brief and the way into its Insights and Analytics." }),
  projects({ id: "p-bricks", icon: "work", target: "project-bricks", press: "#pm-tab-list", act: "Switch to List", done: "project-list-view", auto: true,
    title: "Its bricks", line: "Every job in the project, as a map or a list. Open one to see who holds it." }),
  projects({ id: "p-more", icon: "sliders", target: "project-more", press: 'section[aria-label="More about this project"] button[aria-controls$="-p"]', act: "Open one", done: "project-folded-open", auto: true,
    title: "The rest of it", line: "Budget, rules, activity and the brief, folded away until you need them." }),

  // Plans: what each gives, paying for six months, investors' own, credits
  plans({ id: "pl-cards", icon: "crown", target: "plans-cards",
    title: "Plans", line: "What each plan gives you and costs. Yours is marked." }),
  plans({ id: "pl-pay", icon: "money", target: "plans-pay", press: '[aria-label="How you pay"] [role="radio"]:nth-child(2)', act: "Try six months", done: "plans-six", auto: true,
    title: "Monthly or six months", line: "Six months at once costs less each month." }),
  plans({ id: "pl-for", icon: "chart", only: "plans-both", target: "plans-for", press: '[aria-label="Plans for"] [role="radio"]:nth-child(2)', act: "Look at investor plans", done: "plans-investors", auto: true,
    title: "Plans for investors", line: "Investors have plans of their own." }),
  plans({ id: "pl-credits", icon: "bolt", target: "plans-credits",
    title: "Credits", line: "What Pantara AI work costs, and what you spent this month." }),
];

/** The stops for the places this member has and the screen they are on: a member without a company sees only what opens to them. */
export const stopsFor = (places: readonly string[], phone = false) =>
  JOURNEY.filter((s) => (!s.place || places.includes(s.place)) && (!s.screen || s.screen === (phone ? "phone" : "wide")));

/** Where the tour is: which part, which of that part's stops (from 1) of how many, and where the next part starts. */
export function partOf(stops: readonly Stop[], n: number): { part: Part; at: number; of: number; next: number } {
  const part = stops[n]!.part;
  const first = stops.findIndex((s) => s.part === part);
  const of = stops.filter((s) => s.part === part).length;
  return { part, at: n - first + 1, of, next: first + of };
}

/** The words the card shows for a stop as the page stands: the first phase that holds, else its own. */
export function beatOf(stop: Stop, holds: (c: CheckId) => boolean): { beat: Beat; phase: number } {
  const i = stop.phases?.findIndex((p) => holds(p.when)) ?? -1;
  return i >= 0 ? { beat: stop.phases![i]!.beat, phase: i } : { beat: stop, phase: -1 };
}

export type Box = { left: number; top: number; width: number; height: number };
export type Side = "right" | "left" | "below" | "above" | "corner" | "middle" | "dock";
export type Placed = { x: number; y: number; side: Side; /** a phone card kept off what it lights, scrolling inside */ maxH?: number };

const EDGE = 12, GAP = 18, MIN_CARD = 260; // the head, the title, a first line and the pinned row; past that it may cover a tall target's foot (QA 16 Dec RM-3)
/** The phone's bar along the foot of the screen, which the docked card sits above. */
export const PHONE = 768, BAR = 56;
/** v kept between lo and hi; lo wins when the room is too small for both */
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Where the card goes for a target: on a phone docked above the bar; else beside it (right, then left), under it, over it, or, when the
 *  target fills the screen, in the lower right corner over it; in the middle when there is nothing to point at. */
export function placeCard(t: Box | null, vw: number, vh: number, cw: number, ch: number): Placed {
  if (vw < PHONE) {
    const dock = vh - BAR - EDGE;
    if (!t || t.width <= 0 || t.top + t.height <= dock - ch || t.top >= vh - BAR - 4) return { x: EDGE, y: Math.max(EDGE, dock - ch), side: "dock" };
    // docked it would cover what is lit: over or under it, where there is more room; with room for neither, docked and held short (QA 15 Dec Q15-10)
    const over = t.top - GAP - EDGE, under = dock - (t.top + t.height + GAP);
    if (Math.max(over, under) < MIN_CARD) { const h = Math.min(ch, MIN_CARD); return { x: EDGE, y: dock - h, side: "dock", maxH: h }; }
    const h = Math.min(ch, Math.max(over, under));
    return over >= under ? { x: EDGE, y: t.top - GAP - h, side: "above", maxH: h } : { x: EDGE, y: dock - h, side: "dock", maxH: h };
  }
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

/** The four walls round a window that keep the rest of the page from a press while what is lit takes it (a stop that asks the member to
 *  do something there). */
export function wallsFor(h: Box, vw: number, vh: number): Box[] {
  const right = h.left + h.width, foot = h.top + h.height;
  return [
    { left: 0, top: 0, width: vw, height: h.top },
    { left: 0, top: foot, width: vw, height: Math.max(0, vh - foot) },
    { left: 0, top: h.top, width: h.left, height: h.height },
    { left: right, top: h.top, width: Math.max(0, vw - right), height: h.height },
  ];
}

/** The tour is offered on its own to a member who finished the joining questions in the last two weeks and has not finished or skipped
 *  it (its cookie), never to the members who were here before it. */
export const TOUR_DAYS = 14;
export function tourIsDue(onboarded: Date | null, cookie: string | undefined, now = Date.now()): boolean {
  if (cookie === "done" || !onboarded) return false;
  return now - onboarded.getTime() < TOUR_DAYS * 86_400_000;
}
