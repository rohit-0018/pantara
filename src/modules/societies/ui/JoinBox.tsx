// Who can join a society, in plain words, in its own box (the owner 2026-12-07: "place it somewhere else so it's very easy to understand
// the joining requirement"): the rule with its mark, whether the reader meets it, and what they still need on its own line: a score as a
// bar towards the bar, anything else in a few words. Drawn the same on a card of the list and in a society's own head.
import { Icon, type IconName } from "@/ui/icons";
import type { DoorVerdict } from "../doors";
import { CHIP } from "./type";
import { Reveal } from "@/ui/motion";

/** Who can join, in plain words with a mark, read from the society's door. */
export function joinRule(kind: string, params: unknown): { icon: IconName; label: string; /** the same in a word or two, for a filter */ short: string } {
  const p = (params ?? {}) as { min?: number; threshold?: number };
  switch (kind) {
    case "open": return { icon: "people", label: "Anyone can join", short: "Anyone" };
    case "score_min": return { icon: "shield", label: `Trust Score ${p.min ?? 0}+`, short: "Trust Score" };
    case "field": return { icon: "work", label: "Confirmed work in its field", short: "Confirmed work" };
    case "invite": return { icon: "lock", label: "By invitation only", short: "Invitation" };
    case "vote": return { icon: "check", label: "Members vote you in", short: "Members vote" };
    case "investors": return { icon: "chart", label: "Investors only", short: "Investors" };
    case "investors_pro": return { icon: "crown", label: "Investor Pro only", short: "Investor Pro" };
    default: return { icon: "people", label: "Members decide", short: "Members decide" };
  }
}

/** What the reader still needs, in a few words, when they cannot join yet. */
export function needs(v: DoorVerdict, kind: string): string {
  if (v.removed) return "Removed by the society";
  if (v.refused) return "Not accepted";
  if (v.gauge) return `Needs ${v.gauge.needs} · you have ${v.gauge.value}`;
  if (kind === "invite") return "Ask the owner for an invitation";
  if (kind === "field") return "Needs confirmed work in its field";
  if (kind === "investors" || kind === "investors_pro") return "Needs an investor plan";
  return "Not open to you yet";
}

export function JoinBox({ kind, params, verdict, settled = false, className = "" }: { kind: string; params: unknown; /** where the reader stands; null for a member, an applicant or a visitor */ verdict: DoorVerdict | null | undefined;
  /** a member or a waiting applicant: the rule alone, with nothing said of qualifying */ settled?: boolean; className?: string }) {
  const rule = joinRule(kind, params);
  const v = settled ? null : verdict;
  return (
    <div className={`grid gap-2.5 rounded-[14px] bg-sunk px-3.5 py-3 min-w-0 ${className}`}>
      <div className="flex items-center gap-3 min-w-0">
        <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] bg-surface text-ink"><Icon name={rule.icon} size={15} /></span>
        <span className="grid min-w-0 flex-1">
          <span className="text-[11.5px] font-semibold text-ink-3">To join</span>
          <span className="text-[13.5px] font-semibold text-ink">{rule.label}</span>
        </span>
        {v?.clears && <span className={`${CHIP} bg-verified-room text-verified-deep`}><Icon name="check" size={12} />You qualify</span>}
      </div>
      {/* what the reader still needs, on its own line */}
      {v && !v.clears && (v.gauge && !v.removed && !v.refused ? (
        <div className="grid gap-1.5">
          <Reveal as="span" aria-hidden className="h-1.5 rounded-full bg-surface overflow-hidden"><span className="grow-x block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, Math.round((v.gauge.value / Math.max(1, v.gauge.needs)) * 100))}%` }} /></Reveal>
          <span className="text-[12.5px] text-ink-2">You have <b className="font-semibold text-ink tabular-nums">{v.gauge.value}</b> of {v.gauge.needs}</span>
        </div>
      ) : <span className="text-[12.5px] text-ink-2">{needs(v, kind)}</span>)}
    </div>
  );
}
