// Routing (Checklist 49-51): who is offered each job, checked in order, the first step that fits wins. Steps 1-3 never reach the Market:
// a capital brick goes to the Capital tab, a "You" job to the owner's to-do list, a piece Pantara AI can make whole is made in-house.
// The rest are offered in steps: the company's own team, people the owner already knows, the owner's own choice, then the whole Market.
// Each of the first three waits 48 hours; nobody taking it, it moves on by itself if the owner allowed that, else it comes back to the
// owner. Pure: the database side is in acts/route.ts and route-queries.ts.

export type BrickRoute = "capital" | "owner" | "in_house";
export type OfferStep = "team" | "known" | "chosen" | "market";
export type JobRoute = OfferStep | "capital" | "contest";
export const OFFER_STEPS: OfferStep[] = ["team", "known", "chosen", "market"];
/** The steps that wait for somebody to take the job before it moves on. */
export const WAITING_STEPS: OfferStep[] = ["team", "known", "chosen"];
export const ROUTE_WAIT_HOURS = 48;
export const ROUTE_WAIT_MS = ROUTE_WAIT_HOURS * 3600_000;
/** People the owner already knows are offered a job a few at a time, never a crowd. */
export const KNOWN_MAX = 8;

/** Who each step is, said to the owner. */
export const ROUTE_WORDS: Record<JobRoute | BrickRoute, { label: string; says: string }> = {
  capital: { label: "Capital tab", says: "A raise: listed only in the Capital tab, read by checked investors." },
  owner: { label: "Your to-do list", says: "Only you can do it, so it is on your to-do list and never offered to anybody." },
  in_house: { label: "Pantara AI", says: "Pantara AI makes it itself and it passes the checks, so nobody else is offered it." },
  team: { label: "Your team", says: "Offered first to the people on your team who work in this field. Team work has no Pantara fee and does not count towards your own score." },
  known: { label: "People you know", says: "Offered privately to companies you have worked with, brought in, added or vouched for, who work in this field." },
  chosen: { label: "Your choice", says: "Offered only to the company or society you picked." },
  market: { label: "The Market", says: "On the whole Market, for anyone who can take it." },
  contest: { label: "A contest", says: "A bounty: anyone who meets the entry rules can enter, and you pick the winner." },
};

/** Steps 1-3, for a brick of a plan: where it goes without being offered to anybody, or null when it is offered (steps 4-7). */
export function brickRoute(b: { fieldId: string; by?: "market" | "ai" | "you"; aiFull?: boolean }): BrickRoute | null {
  if (b.fieldId === "CP") return "capital";
  if (b.by === "you") return "owner";
  if (b.by === "ai" && b.aiFull) return "in_house";
  return null;
}

/** A bounty goes out as a contest (Checklist 50.1): anyone who meets the entry rules enters, and the owner picks the winner. A brick is
 *  one when its title says so ("Bug bounty page" is a page about one, not one). */
export const isBounty = (title: string) => /\bbount(?:y|ies)\b/i.test(title) && !/\b(page|policy|programme|program|platform|listing|terms)\b/i.test(title);

export type RouteFacts = {
  /** a contest (a bounty, a competition) or a raise is never offered in steps */ contest?: boolean; capital?: boolean;
  /** money paid in at posting: team work has no money, so a job held from posting skips the team */ heldOnPost?: boolean;
  teamFirst: boolean; knownFirst: boolean;
  /** someone on the team works in the field (and the company holds the licence it needs) */ team: boolean;
  /** how many companies the owner knows that may take it */ known: number;
  /** the owner named one company or one of their societies */ chosen: boolean;
  /** the owner changed the route: start at this step, skipping those before it */ pick?: OfferStep | null;
};

/** Pure: the steps this job is offered in, first to last. Always ends at the Market unless it is a contest or a raise. An owner's own
 *  choice (a company or a society named at posting) is where it starts: they named who should have it. */
export function routeSteps(f: RouteFacts): JobRoute[] {
  if (f.capital) return ["capital"];
  if (f.contest) return ["contest"];
  const fits: Record<OfferStep, boolean> = {
    team: f.teamFirst && f.team && !f.heldOnPost,
    known: f.knownFirst && f.known > 0,
    chosen: f.chosen,
    market: true,
  };
  const from = f.pick ? OFFER_STEPS.indexOf(f.pick) : f.chosen ? OFFER_STEPS.indexOf("chosen") : 0;
  const steps = OFFER_STEPS.slice(from).filter((s) => s === f.pick || fits[s]);
  return steps.length ? steps : ["market"];
}

/** The wait at a step: until when it is offered there, or null when it does not wait (the Market, a contest, a raise). */
export const waitUntil = (step: JobRoute, from = new Date()) => (WAITING_STEPS.includes(step as OfferStep) ? new Date(from.getTime() + ROUTE_WAIT_MS) : null);

/** What the job says about its route, in one line, to its owner. */
export function routeLine(j: { route: string | null; route_next: string[]; route_until: Date | string | null; route_moves_on: boolean; route_waiting_at: Date | string | null; route_held: boolean; team_person_id?: string | null }, when: (d: Date) => string): string | null {
  if (!j.route) return null;
  const now = ROUTE_WORDS[j.route as JobRoute]?.label ?? j.route;
  const next = j.route_next[0] as OfferStep | undefined;
  const then = next ? ROUTE_WORDS[next].label.replace(/^Your /, "your ").replace(/^The /, "the ").replace(/^People/, "people") : null;
  if (j.team_person_id) return `${now}: someone on your team is doing it.`;
  if (j.route_held) return `${now}: offered the moment the step before it finishes.`;
  if (j.route_waiting_at) return `${now}: nobody took it in ${ROUTE_WAIT_HOURS} hours, so it is back with you. Move it on, or pick someone else.`;
  if (!j.route_until) return `${now}.`;
  const until = when(new Date(j.route_until));
  if (!then) return `${now} until ${until}. Then it comes back to you.`;
  return j.route_moves_on ? `${now} until ${until}. If nobody takes it, it goes to ${then} by itself.` : `${now} until ${until}. If nobody takes it, it comes back to you to decide.`;
}
