// One brick on the map: its field as the rule and the small name, its code, its title, where it stands, and Pantara AI's part in it.
// A real button: a press opens its details, or in pick mode picks it for the run.
import { NODE, type MapNode, type Placed } from "../../map";
import { Mark } from "@/ui/Mark";
import { AiBadge, StateMark, Tag, type AiShown } from "./marks";

/** The bricks land column by column, the way the work runs (the Market's .arrive), and a few rows down a column in turn; past the
 *  ninth column the rest land together, so a long map is never waiting on its tail. */
export const LAST_COL = 8;
export const landsAt = (col: number, row = 0) => `${120 + Math.min(col, LAST_COL) * 90 + Math.min(Math.max(row, 0), 4) * 30}ms`;

export function NodeCard({ n, at, ai, pickable, picked, picking, selected, dim, onPress, onFocus }: {
  n: MapNode; at: Placed; ai: AiShown | null; picking: boolean; pickable: boolean; picked: boolean; selected: boolean; dim: boolean;
  onPress: () => void; onFocus: () => void;
}) {
  const done = n.state === "done" || ai?.state === "done";
  const loose = n.state === "waiting" || n.state === "draft";
  const name = picking && pickable ? `${picked ? "Unpick" : "Pick"} ${n.title} for Pantara AI` : `${n.title}${n.code ? `, ${n.code}` : ""}: ${ai ? (ai.state === "done" ? "made by Pantara AI" : ai.state === "running" ? "Pantara AI is making it" : n.label) : n.label}`;
  // a node off the lit chain, or one Pantara AI cannot make in pick mode, loses its colour, never its contrast (its words stay AA)
  // hover reads from the wrapper, whose box never moves, and only the card inside lifts (the house hover grammar, design/11)
  return (
    <div className={`arrive group absolute transition-[filter] duration-[260ms] motion-reduce:transition-none ${dim || (picking && !pickable) ? "grayscale" : ""}`}
      style={{ left: at.x, top: at.y, width: NODE.w, height: NODE.h, "--delay": landsAt(at.col, Math.round((at.y - NODE.padTop) / (NODE.h + NODE.row))), "--rise": "18px" } as React.CSSProperties}>
    <button type="button" data-node={n.id} onClick={onPress} onFocus={onFocus} aria-label={name} aria-pressed={picking && pickable ? picked : undefined}
      className={`relative w-full h-full text-left rounded-[14px] border pl-[15px] pr-3 pt-2.5 pb-2 grid grid-rows-[auto_1fr_auto] gap-1 overflow-hidden cursor-pointer
        transition-[translate,box-shadow,background-color] duration-[260ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
        ${n.ai ? (done ? "border-[1.5px] border-verified" : "border-[1.5px] border-brand") : loose ? "border-dashed border-ink-4" : "border-line"}
        ${selected || picked ? "shadow-[0_0_0_2px_var(--color-brand)]" : n.mine ? "shadow-[0_0_0_2px_var(--color-ink-2)]" : "group-hover:shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--nh)_65%,transparent)]"}`}
      style={{ "--nh": n.field.solid, background: done ? "color-mix(in srgb, var(--color-verified) 9%, var(--color-surface))" : "var(--color-surface)" } as React.CSSProperties}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-[4px]" style={{ background: n.ai ? "linear-gradient(var(--color-brand) 50%, var(--color-verified) 50%)" : done ? "var(--color-verified)" : n.field.solid }} />
      <span className="flex items-center gap-1.5 min-w-0">
        <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: n.field.solid }} />
        <span className="hue-ink text-[11px] font-semibold truncate" style={{ "--hue-ink": n.field.deep } as React.CSSProperties}>{n.field.name}</span>
        <span className="ml-auto shrink-0 inline-flex items-center gap-1">
          {n.ai && <Mark size={18} />}
          {n.sample ? <Tag>Sample</Tag> : n.code && <span className="font-mono text-[10.5px] text-ink-3">{n.code}</span>}
          {picking && pickable && (
            <span aria-hidden className={`grid place-items-center size-[18px] rounded-full border-2 transition-colors ${picked ? "bg-brand border-brand" : "border-ink-3"}`}>
              {picked && <svg width="10" height="10" viewBox="0 0 12 12"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" fill="none" stroke="#1b1420" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </span>
          )}
        </span>
      </span>
      <span className={`text-[13px] font-semibold leading-[1.28] line-clamp-2 ${n.state === "ended" ? "text-ink-3 line-through decoration-ink-4" : "text-ink"}`}>{n.title}</span>
      <span className="flex items-center gap-2 min-w-0">
        {ai ? <AiBadge ai={ai} /> : <StateMark state={n.state} word={n.state === "held" || n.state === "ended" ? n.label : undefined} />}
        {n.mine && <span className="ml-auto rounded-full bg-sunk px-1.5 h-[18px] inline-flex items-center text-[10.5px] font-semibold text-ink-2">Yours</span>}
      </span>
      {ai?.state === "running" && (
        <span aria-hidden className="absolute left-0 right-0 bottom-0 h-[3px] bg-sunk">
          <span className="block h-full bg-brand transition-[width] duration-150 ease-linear motion-reduce:transition-none" style={{ width: `${Math.round((ai.progress ?? 0) * 100)}%` }} />
        </span>
      )}
    </button>
    </div>
  );
}
