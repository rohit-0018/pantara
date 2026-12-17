// A brick in three sizes (client call 2026-11-26, 30:51: "make them in several asset types: mini, medium and large. This is large [the
// Market card], this is mini, and medium is for stuff like in the project"). Large stays the Market's own card. Mini is a map node: the
// card's picture as a band over the brick, its field and price, its title, where it stands. Medium is a row in a list or a panel: the
// picture beside it and the extra details (field, price, state, who holds it, the date, its checks). Both wear the Pantara AI and
// Optional tags side by side, the same shape and size (07:02, 12:43).
import type { CSSProperties } from "react";
import Link from "next/link";
import { Mark } from "@/ui/Mark";
import { stateHue } from "@/ui/proto";
import type { MapNode } from "../../map";
import { MARK, type AiShown } from "../map/marks";
import type { AiTag, BrickExtra, Check } from "./extras";

const AI_WORD: Record<AiTag, string> = { can: "Pantara AI can do this", does: "Pantara AI does this", preview: "Preview by Pantara AI" };
const AI_STATE: Record<AiShown["state"], { word: string; ink: string }> = {
  idle: { word: "Not started", ink: "text-brand-ink" }, queued: { word: "Queued", ink: "text-ink-2" }, running: { word: "Making", ink: "text-brand-ink" },
  done: { word: "Made by AI", ink: "text-verified-deep" }, failed: { word: "Did not finish", ink: "text-disputed-deep" },
};

/** The Pantara AI tag and the Optional tag, side by side and alike (the plan brick's own, agent/ui/BrickParts); small on a map node. */
export function BrickTags({ ai, optional, size = "md", short = size === "sm" }: { ai: AiTag | null | undefined; optional?: boolean; size?: "sm" | "md"; /** "Pantara AI" alone, where the switch beside it says the rest */ short?: boolean }) {
  if (!ai && !optional) return null;
  const pill = `inline-flex items-center rounded-full font-semibold whitespace-nowrap ${size === "md" ? "h-6 px-2.5 gap-1 text-[11.5px]" : "h-[18px] px-1.5 gap-[3px] text-[10.5px]"}`;
  return (
    <span className={`inline-flex items-center shrink-0 ${size === "md" ? "gap-1.5 flex-wrap" : "gap-1"}`}>
      {ai && <span title={AI_WORD[ai]} className={`${pill} bg-brand-soft text-brand-ink`}><Mark size={size === "md" ? 12 : 10} />{short ? "Pantara AI" : AI_WORD[ai]}</span>}
      {optional && <span title="Good to have, not needed for the goal now" className={`${pill} bg-sunk text-ink-2`}>Optional</span>}
    </span>
  );
}

/** A brick's rule down its left: its field's colour, green once done, and persimmon over green on a brick Pantara AI makes. The project's
 *  bricks wear this again in place of their card's picture (user 2026-11-27: the pictures' many colours are not what the client wants,
 *  "go ahead with the previous version"). */
export const ruleOf = (solid: string, { ai = false, done = false }: { ai?: boolean; done?: boolean } = {}) =>
  done ? "var(--color-verified)" : ai ? "linear-gradient(var(--color-brand) 50%, var(--color-verified) 50%)" : solid;

/** Where a node stands in a word and its ink: Pantara AI's part when it makes the brick, else the job's own word. */
export function nodeState(n: MapNode, ai: AiShown | null): { word: string; ink: string } {
  if (n.hold) return { word: n.label, ink: "text-ink-3" };
  if (ai) return { word: ai.state === "running" && ai.progress !== undefined ? `Making ${Math.round(ai.progress * 100)}%` : AI_STATE[ai.state].word, ink: AI_STATE[ai.state].ink };
  return { word: n.state === "held" || n.state === "ended" ? n.label : MARK[n.state].word, ink: MARK[n.state].ink };
}

const DONE = new Set(["confirmed", "paid"]);
const ENDED = new Set(["withdrawn", "expired", "handed_back"]);
/** A job's state in a word and its ink: an open job that waits on an earlier one is not open to anybody yet. */
export function jobState(j: { state: string; derived: string }): { word: string; ink: string } {
  if (DONE.has(j.state)) return { word: "Closed", ink: "text-verified-deep" };
  if (ENDED.has(j.state)) return { word: stateHue(j.state).label, ink: "text-ink-3" };
  if (j.derived === "blocked") return { word: "Waiting", ink: "text-ink-3" };
  if (j.state === "open") return { word: "Open", ink: "text-open-deep" };
  return { word: stateHue(j.state).label, ink: "text-brand-ink" };
}

/** The mini brick's face, inside the map node's button (map/NodeCard) and under the pointer while it is dragged. */
export function MiniBrick({ n, x, ai, still = false }: { n: MapNode; x?: BrickExtra; ai: AiShown | null; /** the made piece sits on the right (map/MadeStill) */ still?: boolean }) {
  const st = nodeState(n, ai);
  const meta = n.holder && n.state === "held" ? n.holder : n.due && n.state !== "done" ? `due ${n.due}` : null;
  const done = n.state === "done" || ai?.state === "done";
  return (
    <>
      {/* the map's own look again (user 2026-11-27): a white brick with its field's rule down the left, not the card's picture on top */}
      <span aria-hidden className="absolute inset-y-0 left-0 w-[4px]" style={{ background: ruleOf(n.field.solid, { ai: !!n.ai, done }) }} />
      <span className="grid grid-rows-[auto_minmax(0,1fr)_auto] gap-1 pl-[15px] pr-3 pt-2.5 pb-2 min-h-0 flex-1 min-w-0">
        <span className="flex items-center gap-1.5 min-w-0 text-[11px] leading-[14px]">
          <span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: n.field.solid }} />
          <span className="hue-ink font-semibold truncate min-w-0" style={{ "--hue-ink": n.field.deep } as CSSProperties}>{n.field.name}</span>
          {n.price && <span className="ml-auto shrink-0 font-semibold text-ink tabular-nums">{n.price}</span>}
        </span>
        <span className={`text-[13px] font-semibold leading-[1.22] line-clamp-2 break-words ${still ? "pr-11" : ""} ${n.state === "ended" ? "text-ink-3 line-through decoration-ink-4" : "text-ink"}`}>{n.title}</span>
        <span className="flex items-center gap-1 min-w-0 text-[11px] leading-[14px]">
          <span className={`font-semibold whitespace-nowrap tabular-nums ${st.ink}`}>{st.word}</span>
          {meta && <span className="text-ink-3 truncate min-w-0">· {meta}</span>}
          <span className="ml-auto shrink-0 inline-flex items-center gap-1">
            {(x?.ai || x?.optional) && <BrickTags ai={x.ai} optional={x.optional} size="sm" />}
            {n.mine && <span className="font-semibold text-ink-2">Yours</span>}
          </span>
        </span>
      </span>
    </>
  );
}

/** A brick's checks: what done means, each met once both sides ticked it (or the job closed). */
export function Checks({ checks }: { checks: Check[] | null | undefined }) {
  const met = checks?.filter((c) => c.met).length ?? 0;
  return (
    <section aria-label="Checks" className="grid gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-[13px] font-semibold text-ink">Checks</h4>
        {!!checks?.length && <span className="text-[12px] text-ink-3 tabular-nums">{met} of {checks.length} met</span>}
      </div>
      {!checks?.length ? <p className="text-[12.5px] text-ink-3">No checks on this brick yet.</p> : (
        <ul className="grid gap-1.5">
          {checks.map((c, i) => (
            <li key={i} className="flex items-start gap-2 text-[12.5px] leading-[1.45] min-w-0">
              <span aria-hidden className={`mt-[2px] grid place-items-center size-4 shrink-0 rounded-[5px] ${c.met ? "bg-verified" : "border border-ink-4"}`}>
                {c.met && <svg width="10" height="10" viewBox="0 0 12 12"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" fill="none" stroke="#1b1420" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
              <span className={`min-w-0 break-words ${c.met ? "text-ink" : "text-ink-2"}`}><span className="sr-only">{c.met ? "Met: " : "Not met yet: "}</span>{c.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export type Medium = {
  title: string; href?: string | null; field: { name: string; solid: string; deep: string }; price?: string | null;
  state: { word: string; ink: string }; holder?: React.ReactNode; due?: string | null;
  ai?: AiTag | null; optional?: boolean; checks?: Check[] | null; mine?: boolean; note?: React.ReactNode; children?: React.ReactNode;
};

/** The medium brick: a row in the project's lists and panels, its field's rule beside it (its card's picture until 2026-11-27), opening to
 *  the full job. */
export function MediumBrick({ title, href, field, price, state, holder, due, ai, optional, checks, mine, note, children }: Medium) {
  const met = checks?.filter((c) => c.met).length ?? 0;
  const name = <span className="block text-[14.5px] font-semibold leading-[1.3] text-ink break-words line-clamp-3">{title}</span>;
  return (
    <article className={`grid grid-cols-[4px_minmax(0,1fr)] rounded-[18px] border bg-surface overflow-hidden min-w-0 ${mine ? "border-ink shadow-[0_0_0_1px_var(--color-ink)]" : "border-line"}`}>
      <span aria-hidden style={{ background: ruleOf(field.solid, { ai: !!ai }) }} />
      <div className="grid content-start gap-1.5 p-3 min-w-0">
        <div className="flex items-start gap-2 min-w-0">
          <span className="hue-ink text-[12px] font-semibold truncate min-w-0" style={{ "--hue-ink": field.deep } as CSSProperties}>{field.name}</span>
          {price && <span className="ml-auto shrink-0 text-[13px] font-semibold text-ink tabular-nums whitespace-nowrap">{price}</span>}
        </div>
        {href ? <Link href={href} className="w-fit max-w-full hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink rounded-[4px]">{name}</Link> : name}
        <div className="flex items-center gap-x-1.5 gap-y-0.5 flex-wrap text-[12px] min-w-0">
          <span className={`font-semibold ${state.ink}`}>{state.word}</span>
          {holder && <span className="text-ink-2 min-w-0 break-words">· {holder}</span>}
          {due && <span className="text-ink-3 whitespace-nowrap">· {due}</span>}
          {!!checks?.length && <span className="text-ink-3 whitespace-nowrap tabular-nums">· {met} of {checks.length} checks</span>}
          {mine && <span className="text-ink font-semibold whitespace-nowrap">· Yours</span>}
        </div>
        {(ai || optional) && <BrickTags ai={ai} optional={optional} />}
        {note}
        {children}
      </div>
    </article>
  );
}
