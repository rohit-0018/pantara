// A brick's readiness (Kirill 2026-12-08: "every human piece arrives ready to work ... before any piece reaches a person, it must pass a
// readiness check"): six parts, each there or not, and who it waits on when it is not. Pure, so the board, the brick page and the tests
// read one rule.
// PLACEHOLDER (backend): the readiness check is not a stored rule yet. It is worked out here from what the page can already read (the
// job's brief and project objective, its criteria, whether its money is held, its deadline); the AI draft and the access grants have no
// backend yet, so those two parts read "soon" and are left out of Ready. Unready bricks are still listed (they should stay with the AI or
// the owner until fixed); the board only sorts them last.

export type PartKey = "context" | "draft" | "access" | "checklist" | "price" | "deadline";
/** ready: the part is there; missing: it is not, and someone must add it; soon: Pantara cannot tell yet (no backend for it) */
export type PartState = "ready" | "missing" | "soon";
export type Part = { key: PartKey; label: string; state: PartState; /** who a missing part waits on, in a chip's few words */ wait: string | null };

export const PART_LABEL: Record<PartKey, string> = {
  context: "Context", draft: "AI draft", access: "Access", checklist: "Checklist", price: "Price held", deadline: "Deadline",
};
export const PART_ORDER: readonly PartKey[] = ["context", "draft", "access", "checklist", "price", "deadline"];

/** Who a missing part waits on: the draft is Pantara AI's to make, everything else is the owner's to add. */
const WAIT: Record<PartKey, string> = {
  context: "Waiting on the owner", draft: "With Pantara AI", access: "Waiting on the owner", checklist: "Waiting on the owner",
  price: "Owner to fund", deadline: "Waiting on the owner",
};

export type ReadinessInput = {
  /** the job's own brief */ description: string | null | undefined;
  /** the project's objective, when the brick is a step of one */ objective?: string | null;
  /** how many done criteria it carries */ criteria: number;
  /** the whole price is paid in and held */ held: boolean;
  deadline: Date | string | null | undefined;
  /** null: no backend can say yet */ draft?: boolean | null;
  /** null: no backend can say yet */ access?: boolean | null;
};

export type Readiness = { parts: Part[]; /** parts there */ n: number; /** parts that can be known */ of: number; ready: boolean };

const has = (s: string | null | undefined) => !!s && s.trim().length > 0;

export function readiness(x: ReadinessInput): Readiness {
  const known: Record<PartKey, boolean | null> = {
    context: has(x.description) || has(x.objective),
    draft: x.draft ?? null,
    access: x.access ?? null,
    checklist: x.criteria > 0,
    price: x.held,
    deadline: !!x.deadline,
  };
  const parts = PART_ORDER.map((key): Part => {
    const v = known[key];
    const state: PartState = v === null ? "soon" : v ? "ready" : "missing";
    return { key, label: PART_LABEL[key], state, wait: state === "missing" ? WAIT[key] : null };
  });
  const of = parts.filter((p) => p.state !== "soon").length;
  const n = parts.filter((p) => p.state === "ready").length;
  return { parts, n, of, ready: n === of };
}

/** The board's order: ready first, then a project's step before a lone job, then the soonest due; not ready last. */
export function boardOrder<T extends { ready: Readiness; project: unknown; deadline: Date | string | null; waits: number }>(a: T, z: T): number {
  const rank = (b: T) => (b.ready.ready ? 0 : 2) + (b.waits > 0 ? 1 : 0);
  if (rank(a) !== rank(z)) return rank(a) - rank(z);
  if (!!a.project !== !!z.project) return a.project ? -1 : 1;
  if (a.ready.n !== z.ready.n) return z.ready.n - a.ready.n;
  const t = (b: T) => (b.deadline ? new Date(b.deadline).getTime() : Infinity);
  return t(a) - t(z);
}
