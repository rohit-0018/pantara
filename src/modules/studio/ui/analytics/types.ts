// What a Business Analytics card is drawn from: plain strings and numbers, worked out on the server, so the client grid only draws.
import type { IconName } from "@/ui/icons";

export type Seg = { label: string; value: number; color: string; /** said in the mark's tooltip and the legend */ note: string };
export type Chart =
  | { kind: "donut"; segs: Seg[]; label: string }
  | { kind: "bar"; segs: Seg[]; label: string }
  | { kind: "columns"; cols: { label: string; closed: number; held: number; rest: number }[]; at: number; label: string }
  | { kind: "bars"; rows: { label: string; value: number; color: string; note: string }[]; label: string }
  | { kind: "range"; rows: { label: string; lo: number; mid: number; hi: number; at: number; color: string; note: string }[]; label: string };

/** A way on from a figure: a page that exists, or words sent to the project's own conversation in the Studio as the member's message. */
export type Move = { label: string; href: string } | { label: string; ask: string };
export type Row = { label: string; sub?: string; value?: string; color?: string; href?: string; tag?: string };
export type Group = { title: string; rows: Row[]; empty?: string };
/** A finding turned into work: what was found, and what the Studio is asked to make of it. */
export type Proposal = { say: string; ask: string };

export type CardSpec = {
  key: string; title: string; icon: IconName; /** a solid colour from the data (a field's, a state's, the brand's) */ accent: string;
  figure: string; unit?: string; line: string; chart: Chart | null;
  /** no stored rows behind it yet: drawn from the sample below and tagged so */ sample?: boolean;
  action: Move | null;
  detail: { lead: string; groups: Group[]; moves: Move[]; proposals: Proposal[] };
};
export type SoonSpec = { key: string; title: string; icon: IconName; line: string };
