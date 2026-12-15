// Home's "Needs you now" (Kirill's review, 2026-11-22: "Home should surface overdue items"). The member's own work is read once (jobs
// workList) and the unread counts and the money owed come from reads the frame already makes; this puts them in one order: what is
// late first, then the moves that are the member's, then what falls due within a week, then messages, notices and money. Pure, so the
// order is tested without a database.

export type WorkLike = {
  id: string; code: string; title: string; state: string; deadline: Date | string | null;
  move: string | null; waitsOn: string | null; overdue: boolean; demo?: boolean | null; hue_solid?: string | null;
};
export type Need = {
  key: string; kind: "late" | "move" | "rule" | "yours" | "soon" | "messages" | "notices" | "money"; href: string; title: string; what: string;
  /** "2 days late", "due in 5 hours"; null when the row has no clock */ when: string | null;
  code?: string; state?: string; demo?: boolean; hue?: string; money?: { minor: bigint; currency: string };
};

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, WEEK = 7 * DAY;

/** A span of time in the house's plain words: minutes under an hour, hours under a day, days after. */
export function inWords(ms: number): string {
  const a = Math.abs(ms);
  if (a < HOUR) { const m = Math.max(1, Math.round(a / MIN)); return `${m} min`; }
  if (a < DAY) { const h = Math.round(a / HOUR); return `${h} hour${h === 1 ? "" : "s"}`; }
  const d = Math.round(a / DAY); return `${d} day${d === 1 ? "" : "s"}`;
}

const at = (d: Date | string | null) => (d ? +new Date(d) : null);
const soonest = (a: WorkLike, z: WorkLike) => (at(a.deadline) ?? Infinity) - (at(z.deadline) ?? Infinity);

export function needsNow(
  work: { overdue: WorkLike[]; toMove: WorkLike[]; next: WorkLike[] },
  extra: { messages: number; notices: number; owed: { minor: bigint; currency: string }[]; /** the owner's own jobs in their projects (studio ownerToDos) */ yours?: { planId: string; seq: number; title: string; projectCode: string; projectTitle: string }[]; /** work a Rule suggested, or held back from starting (projects ruleToDos) */ rules?: { ruleId: string; title: string; heldWhy: string | null; projectCode: string; projectTitle: string }[] },
  now = new Date(), max = 8,
): { rows: Need[]; more: number } {
  const t = +now, seen = new Set<string>(), rows: Need[] = [];
  const job = (r: WorkLike, kind: Need["kind"], what: string, when: string | null) => {
    if (seen.has(r.id)) return; seen.add(r.id);
    rows.push({ key: r.id, kind, href: `/jobs/${r.code}`, title: r.title, what, when, code: r.code, state: r.state, demo: !!r.demo, hue: r.hue_solid ?? undefined });
  };
  const due = (r: WorkLike) => { const d = at(r.deadline); return d === null ? null : d >= t ? `due in ${inWords(d - t)}` : `${inWords(t - d)} late`; };

  // late first, the longest late at the top
  for (const r of [...work.overdue].sort(soonest)) job(r, "late", r.move ? `Your move: ${r.move}` : r.waitsOn ? `Waiting on ${r.waitsOn}` : "Past its deadline", due(r));
  // then the member's own moves, soonest deadline first, a move with no deadline last
  for (const r of [...work.toMove].sort(soonest)) job(r, "move", `Your move: ${r.move}`, due(r));
  // then the work a Rule put on the to-do list when its line was crossed (Checklist 7, 43): suggested, or held back by a limit
  for (const r of extra.rules ?? []) rows.push({ key: `rule-${r.ruleId}`, kind: "rule", href: `/projects/${r.projectCode}#rules`, title: r.title, what: `${r.heldWhy ? "Pantara asks first" : "A Rule suggests it"} · ${r.projectTitle}`, when: null, code: r.projectCode });
  // then the owner's own jobs in their projects, the work only they can do (Checklist 23, 46): the same rows the project counts as waiting on them
  for (const y of extra.yours ?? []) rows.push({ key: `yours-${y.planId}-${y.seq}`, kind: "yours", href: `/projects/${y.projectCode}#run`, title: y.title, what: `Yours to do · ${y.projectTitle}`, when: null, code: y.projectCode });
  // then what falls due within a week and waits on somebody else
  for (const r of [...work.next].sort(soonest)) { const d = at(r.deadline); if (d !== null && d >= t && d - t <= WEEK) job(r, "soon", r.waitsOn ? `Waiting on ${r.waitsOn}` : "Due soon", due(r)); }

  if (extra.messages > 0) rows.push({ key: "messages", kind: "messages", href: "/inbox", title: `${extra.messages} unread message${extra.messages === 1 ? "" : "s"}`, what: "In your Inbox", when: null });
  if (extra.notices > 0) rows.push({ key: "notices", kind: "notices", href: "/notifications", title: `${extra.notices} new notice${extra.notices === 1 ? "" : "s"}`, what: "In your notifications", when: null });
  for (const o of extra.owed) if (o.minor > 0n) rows.push({ key: `owed-${o.currency}`, kind: "money", href: "/money", title: "Delivered, not yet paid", what: "Owed to you once both sides tick", when: null, money: o });

  return { rows: rows.slice(0, max), more: Math.max(0, rows.length - max) };
}

/** Home's "Your projects, live": each running project's steps with whether each is late (past its date and still live; a dispute is
 *  the operator's clock, not lateness), its next date in the member's own format. */
export function projectsLive(
  projects: { id: string; code: string; title: string; done: number; due: Date | null; jobs: { id: string; title: string; state: string; dueAt: number | null }[] }[],
  date: (d: Date) => string, now = Date.now(), max = 6,
) {
  return projects.slice(0, max).map((p) => ({ id: p.id, code: p.code, title: p.title, done: p.done, due: p.due ? date(p.due) : null,
    jobs: p.jobs.map((j) => ({ id: j.id, title: j.title, state: j.state, late: j.dueAt !== null && j.dueAt < now && j.state !== "disputed" })) }));
}
