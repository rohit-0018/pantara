// One brick on the map, drawn as the mini brick (client call 2026-11-26, 12:53 and 30:51): the card's picture as a band with the
// Pantara AI and Optional tags on it, its field and price, its title, where it stands. A real button: a press opens its details; while a
// brick is being moved, a press on another says where it goes. Dragged by the owner (map/MapCanvas).
import { NODE, type MapNode, type Placed } from "../../map";
import { MiniBrick, nodeState } from "../brick/BrickCard";
import type { BrickExtra } from "../brick/extras";
import type { AiShown } from "./marks";
import { nodeKind, workIdOf } from "../map-model";
import { MadeStill } from "./MadeStill";

/** The bricks land column by column, the way the work runs (the Market's .arrive), and a few rows down a column in turn; past the
 *  ninth column the rest land together, so a long map is never waiting on its tail. */
export const LAST_COL = 8;
export const landsAt = (col: number, row = 0) => `${120 + Math.min(col, LAST_COL) * 90 + Math.min(Math.max(row, 0), 4) * 30}ms`;

export function NodeCard({ n, at, ai, x, pickable, picking, pickWord = "Put it by", selected, dim, target = false, lifted = false, onPress, onFocus }: {
  n: MapNode; at: Placed; ai: AiShown | null; x?: BrickExtra; picking: boolean; pickable: boolean; /** what a press does while a brick is moved */ pickWord?: string;
  selected: boolean; dim: boolean; /** a dragged brick is over this one */ target?: boolean; /** this brick is the one being dragged */ lifted?: boolean;
  onPress: () => void; onFocus: () => void;
}) {
  const done = n.state === "done" || ai?.state === "done";
  const madeId = ai?.state === "done" ? workIdOf(n.ai?.href ?? null) : null;
  const loose = n.state === "waiting" || n.state === "draft";
  const tags = [x?.ai ? "Pantara AI can do this" : null, x?.optional ? "optional" : null].filter(Boolean).join(", ");
  const name = picking && pickable ? `${pickWord} ${n.title}` : `${n.title}: ${nodeState(n, ai).word}${n.price ? `, ${n.price}` : ""}${tags ? `, ${tags}` : ""}`;
  // a node off the lit chain, or one a moved brick cannot go by, loses its colour, never its contrast (its words stay AA)
  // hover reads from the wrapper, whose box never moves, and only the card inside lifts (the house hover grammar, design/11)
  return (
    <div data-brick={nodeKind(n, ai)} className={`arrive group absolute transition-[filter,opacity] duration-[260ms] motion-reduce:transition-none ${dim || (picking && !pickable) ? "grayscale" : ""} ${lifted ? "opacity-40" : ""}`}
      style={{ left: at.x, top: at.y, width: NODE.w, height: NODE.h, "--delay": landsAt(at.col, Math.round((at.y - NODE.padTop) / (NODE.h + NODE.row))), "--rise": "18px" } as React.CSSProperties}>
    <button type="button" data-node={n.id} onClick={onPress} onFocus={onFocus} aria-label={name} title={n.title}
      className={`relative w-full h-full text-left rounded-[14px] border flex flex-col overflow-hidden cursor-pointer
        transition-[translate,box-shadow,background-color] duration-[260ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
        ${n.ai ? (done ? "border-[1.5px] border-verified" : "border-[1.5px] border-brand") : loose ? "border-dashed border-ink-4" : "border-line"}
        ${target ? "shadow-[0_0_0_3px_var(--color-brand)] -translate-y-0.5" : selected ? "shadow-[0_0_0_2px_var(--color-brand)]" : picking && pickable ? "group-hover:shadow-[0_0_0_2px_var(--color-brand)]" : n.mine ? "shadow-[0_0_0_2px_var(--color-ink-2)]" : "group-hover:shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--nh)_65%,transparent)]"}`}
      style={{ "--nh": n.field.solid, background: done ? "color-mix(in srgb, var(--color-verified) 9%, var(--color-surface))" : "var(--color-surface)" } as React.CSSProperties}>
      <MiniBrick n={n} x={x} ai={ai} still={!!madeId} />
      {madeId && <MadeStill workId={madeId} />}
      {ai?.state === "running" && (
        <span aria-hidden className="absolute left-0 right-0 bottom-0 h-[3px] bg-sunk">
          <span className="block h-full bg-brand transition-[width] duration-150 ease-linear motion-reduce:transition-none" style={{ width: `${Math.round((ai.progress ?? 0) * 100)}%` }} />
        </span>
      )}
    </button>
    </div>
  );
}
