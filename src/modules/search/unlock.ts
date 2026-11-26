// Places that open one after another (2026-11-18, the client: new members found Pantara overwhelming, about twenty places on day one).
// A new company starts with what it needs to begin: Home, the Market, Companies, Prices, Post a job, Plans, the Assistant, Trust and the
// account's own doors. The rest open from what the company has done, read from the records it already has (nothing new is stored):
// its first job, posted or taken; its first conversation; the first job of its that money moved on (taken); its first confirmed job.
// A locked place still shows, dimmed, with the one line that says how it opens, and every page still works by its address: only the
// way round changes. Something waiting in a place (a badge) opens it, so nothing that needs the member is ever behind a lock.
// Operators, members whose company has done all three steps, and anyone who chose "Show everything" (a cookie per device) see every place.

/** What a company has done so far, read from its jobs and conversations. */
export type Steps = { job: boolean; talk: boolean; moving: boolean; confirmed: boolean };

/** The cookie that keeps "Show everything" on this device: "all" shows every place whatever the company has done. */
export const NAV_COOKIE = "pantara-nav";

type Need = keyof Steps;
/** The three steps Home's card walks a new company through, in order, with what each opens. A conversation is not a step of its own:
 *  it opens the Inbox early, for a company someone wrote to before it had a job. */
export const STEPS: { need: Need; done: string; todo: string; opens: string }[] = [
  { need: "job", done: "Your first job", todo: "Post a job, or take one from the Market", opens: "My Work, your Inbox, Projects and Studio" },
  { need: "moving", done: "Money moving", todo: "When a job of yours is taken, its money is held and starts to move", opens: "Money" },
  { need: "confirmed", done: "Your first confirmed job", todo: "Deliver it, or confirm a delivery, and your record begins", opens: "your Record, the Wire, Network, the Race, Societies and SEO" },
];

/** Each place that waits, what opens it, and the line its lock says. Paths not here are open from the first day. */
const LOCKS: Record<string, { needs: Need[]; why: string }> = {
  "/work": { needs: ["job"], why: "Opens with your first job, posted or taken." },
  "/projects": { needs: ["job"], why: "Opens with your first job, posted or taken." },
  "/studio": { needs: ["job"], why: "Opens after your first job: plan bigger work in a sentence." },
  // a conversation or a job: every job opens a room, so a company with a job has somewhere to talk
  "/inbox": { needs: ["talk", "job"], why: "Opens with your first message or your first job." },
  "/inbox/requests": { needs: ["talk", "job"], why: "Opens with your first message or your first job." },
  "/money": { needs: ["moving"], why: "Opens when money first moves: when a job of yours is taken." },
  "/wire": { needs: ["confirmed"], why: "Opens with your first confirmed job." },
  "/network": { needs: ["confirmed"], why: "Opens with your first confirmed job." },
  "/race": { needs: ["confirmed"], why: "Opens with your first confirmed job." },
  "/record": { needs: ["confirmed"], why: "Opens with your first confirmed job: that is where your record begins." },
  "/societies": { needs: ["confirmed"], why: "Opens with your first confirmed job." },
  "/societies/new": { needs: ["confirmed"], why: "Opens with your first confirmed job." },
  "/seo": { needs: ["confirmed"], why: "Opens with your first confirmed job." },
};

/** The places still locked for this company, each with the line that says how it opens. Empty when everything shows. */
export function lockedPlaces(steps: Steps | null, opts: { showAll?: boolean; operator?: boolean; badges?: Record<string, number> } = {}): Record<string, string> {
  if (!steps || opts.showAll || opts.operator) return {};
  const out: Record<string, string> = {};
  for (const [path, lock] of Object.entries(LOCKS)) {
    if (lock.needs.some((n) => steps[n])) continue;
    if ((opts.badges?.[path] ?? 0) > 0) continue; // something waits there: never behind a lock
    out[path] = lock.why;
  }
  return out;
}

/** The lock on a path, matching a place's own sub-pages ("/record/acme" is the Record's), or null when it is open. */
export function lockOf(locked: Record<string, string>, path: string): string | null {
  if (locked[path]) return locked[path]!;
  const base = Object.keys(locked).filter((k) => path.startsWith(`${k}/`)).sort((a, b) => b.length - a.length)[0];
  return base ? locked[base]! : null;
}

/** The step (an index into STEPS) that opens a place, or null for a place open from the first day. A place two things open (the Inbox:
 *  a message or a job) belongs to the earliest step that opens it. */
export function stepOf(path: string): number | null {
  const lock = LOCKS[path];
  if (!lock) return null;
  const i = STEPS.findIndex((s) => lock.needs.includes(s.need));
  return i < 0 ? null : i;
}

/** The step to do next, or null once all three are done. */
export function nextStep(steps: Steps | null): (typeof STEPS)[number] | null {
  if (!steps) return null;
  return STEPS.find((s) => !steps[s.need]) ?? null;
}
