// The four boards: what each counts, in one sentence, and the hue it is drawn in (legacy BOARDS; SURFACE_HUE.race is TK amber).
import { fmt } from "@/core/money";
import type { BoardId, RaceBoard, RaceRow } from "../race-queries";

export type BoardMeta = { id: BoardId; /** the list in RaceBoard.lists this board reads */ list: string; href: string; name: string; quantity: string; /** the same said of one ("1 job confirmed", not "1 jobs confirmed") */ one?: string; gloss: string; /** what an empty board says, and what would put somebody on it */ empty: string; hue: { solid: string; room: string; deep: string }; value: (r: RaceRow) => string; num: (r: RaceRow) => number };

const HUE = {
  height: { solid: "var(--color-d-tk)", room: "var(--color-d-tk-room)", deep: "var(--color-d-tk-deep)" },
  breadth: { solid: "var(--color-d-in)", room: "var(--color-d-in-room)", deep: "var(--color-d-in-deep)" },
  flow: { solid: "var(--color-d-cp)", room: "var(--color-d-cp-room)", deep: "var(--color-d-cp-deep)" },
  chain: { solid: "var(--color-d-fe)", room: "var(--color-d-fe-room)", deep: "var(--color-d-fe-deep)" },
};

/** The four boards as this address reads them: Height discounted when `weighted` (it belongs to Height and travels nowhere else, legacy race
 *  ROUND NINE), Flow in one currency of those paid out. */
export function boardsFor({ weighted = false, cur, currencies }: { weighted?: boolean; cur?: string; currencies: string[] }): BoardMeta[] {
  const c = cur && currencies.includes(cur) ? cur : currencies[0];
  return [
    weighted
      ? { id: "height", list: "weighted", href: "/race?w=1", name: "Height", quantity: "jobs confirmed, repeat clients discounted", empty: "Nobody on the boards has a job confirmed by the other side yet.", gloss: "Confirmed deliveries, with the k-th job for the same client counted as 1/k.", hue: HUE.height, value: (r) => `${r.weighted}`, num: (r) => r.weighted }
      : { id: "height", list: "height", href: "/race", name: "Height", quantity: "jobs confirmed", one: "job confirmed", empty: "Nobody on the boards has a job confirmed by the other side yet.", gloss: "Confirmed deliveries and nothing else.", hue: HUE.height, value: (r) => `${r.height}`, num: (r) => r.height },
    { id: "breadth", list: "breadth", href: "/race?b=breadth", name: "Breadth", quantity: "different fields", one: "field", empty: "Nobody on the boards has confirmed work in any field yet.", gloss: "How many separate fields a company has confirmed work in.", hue: HUE.breadth, value: (r) => `${r.breadth}`, num: (r) => r.breadth },
    { id: "flow", list: `flow:${c ?? ""}`, href: c && c !== currencies[0] ? `/race?b=flow&cur=${c}` : "/race?b=flow", name: "Flow", quantity: `paid out in ${c ?? "any currency"}`,
      empty: "Nothing has been paid out yet to a company on the boards: a job counts here once its held money is released and sent, after the fee.", gloss: "Money paid out to the company that did the work, after Pantara's fee. Each currency is its own board: nothing is converted or added across them.", hue: HUE.flow, value: (r) => fmt(r.flow[c ?? ""] ?? 0n, c ?? "GBP"), num: (r) => Number(r.flow[c ?? ""] ?? 0n) },
    { id: "chain", list: "chain", href: "/race?b=chain", name: "Chain", quantity: "projects finished", one: "project finished", empty: "No company on the boards has carried a confirmed job inside a project yet.", gloss: "Projects a company carried a confirmed job inside that finished: every step confirmed or paid. One still running counts only between equals.", hue: HUE.chain, value: (r) => `${r.landed}`, num: (r) => r.landed },
  ];
}

export const listOf = (r: RaceBoard, b: BoardMeta) => r.lists[b.list] ?? [];
export const placeOn = (r: RaceBoard, b: BoardMeta) => { const i = r.myId ? listOf(r, b).findIndex((e) => e.id === r.myId) : -1; return i < 0 ? null : i + 1; };

/** How far past its first rows a board opens (legacy lib/past): a closed set of rungs, the last always the whole board; anything else is refused by name. */
export function pastEnd(asked: string | undefined, base: number, total: number) {
  const rungs = [1, 3, 10].map((s) => base * s).filter((n, i) => i === 0 || n < total);
  if (rungs[rungs.length - 1]! < total) rungs.push(total);
  const i = asked === undefined ? 0 : rungs.indexOf(Number(asked));
  if (i < 0) return { cap: base, next: rungs[1] ?? null, rungs, refused: asked!.slice(0, 40) };
  return { cap: rungs[i]!, next: rungs[i + 1] ?? null, rungs, refused: null };
}

export const ordinal = (n: number) => { const s = ["th", "st", "nd", "rd"]; const v = n % 100; return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`; };
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
