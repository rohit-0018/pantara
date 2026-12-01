// The Plans page's drawings, as numbers (client via the user, 2026-12-01: Xeeno's bricks and credits chart, and the investors on their own
// page with the same kind of switch as Monthly or Six months). A cap's use is a stack of bricks, one a slot, the floor laid before a second
// layer and at most twelve drawn; the credits ring is this month's spends end to end, each kind in the colour that is its own; the page
// opens on the companies' plans unless its address asks for the investors'.

/** A brick in the stack: where it stands on the isometric grid, and its place in the order it was laid. */
export type Cube = { gx: number; gy: number; gz: number; at: number };
/** The twelve places, in the order they are filled: a three by three floor from the back, then three on top of its back corner. */
const SLOTS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [2, 0, 0], [1, 1, 0], [0, 2, 0], [2, 1, 0], [1, 2, 0], [2, 2, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1],
];
export const BRICKS_DRAWN = SLOTS.length;

/** One brick a slot in use, the first twelve drawn and the rest said as `more`; painted farthest first, each keeping the place it was laid in. */
export function brickStack(used: number): { cubes: Cube[]; more: number } {
  const n = Math.max(0, Math.floor(used));
  const cubes = SLOTS.slice(0, Math.min(n, SLOTS.length)).map(([gx, gy, gz], at) => ({ gx, gy, gz, at }));
  cubes.sort((a, b) => a.gx + a.gy + a.gz - (b.gx + b.gy + b.gz) || a.gz - b.gz);
  return { cubes, more: n - cubes.length };
}

/** A spend this month, as creditUse gives it. */
export type Spend = { kind: string; label: string; n: number };
/** Each charged kind's own colour slot (plans-depth.css --k1 to --k6, the six validated in both themes); a kind not listed is drawn as the rest. */
export const SLOT_OF: Readonly<Record<string, number>> = { answer: 1, ai_work_std: 2, ai_work: 3, decompose: 4, ai_work_small: 5, draft: 6 };
/** A spend's arc of the ring: its share and where it runs, as fractions of the whole ring. */
export type Arc = Spend & { slot: number | null; share: number; from: number; to: number };

/** This month's spends end to end round the ring, in the order given; a kind with nothing spent draws no arc. */
export function donutArcs(kinds: readonly Spend[]): Arc[] {
  const spent = kinds.filter((k) => k.n > 0);
  const total = spent.reduce((t, k) => t + k.n, 0);
  let at = 0;
  return spent.map((k) => {
    const share = k.n / total;
    const arc = { ...k, slot: SLOT_OF[k.kind] ?? null, share, from: at, to: at + share };
    at += share;
    return arc;
  });
}

/** A share in whole percent; a sliver that rounds to nothing is said as under 1%. */
export const shareWords = (share: number) => (share > 0 && share < 0.005 ? "under 1%" : `${Math.round(share * 100)}%`);

export type PlansFor = "companies" | "investors";
/** Which plans the page opens on: the investors' when the address asks (?for=investor, #investor, or an investor plan's own anchor). */
export const plansFor = (param?: string | null, hash?: string | null): PlansFor =>
  param === "investor" || param === "investors" || hash === "#investor" || !!hash?.startsWith("#plan-investor") ? "investors" : "companies";
