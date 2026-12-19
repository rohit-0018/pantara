// One Synergy link as a card (design/59): who it joins and which way the help runs, its strength, its top three reasons in plain words, who
// sees it, and what can be done with it (LinkActions). Redrawn 2026-12-19: the marks and the ring say what three lines of small type did.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { KIND_WORDS } from "../factors";
import type { LinkView, ActionTargets } from "../queries";
import { LinkActions } from "./LinkActions";
import { CHIP, KIND_ICON, Sides, Strength, WAY } from "./marks";
import "./links.css";

type Gate = { ok: true } | { ok: false; why: string };
const LED: Record<string, string> = { paid_job: "Led to a paid job", intro: "Led to an introduction" };

/** Who sees this line (95.2): a private link and an introduction only the reader, the rest the reader and them. */
export function seenBy(l: Pick<LinkView, "privateMine" | "kind">): "Only you" | "You and them" {
  return l.privateMine || l.kind === "intro" || l.kind === "money" ? "Only you" : "You and them";
}

export function LinkCard({ link: l, targets, gate, outside, me, compact = false, at = 0 }: { link: LinkView; targets?: ActionTargets; gate: Gate; outside?: { label: string; href: string }[]; /** the reader's own handle, for its mark */ me?: string | null; compact?: boolean; /** its place in the list, for the entrance */ at?: number }) {
  const seen = seenBy(l);
  return (
    <article id={`l-${l.id}`} className="syn-card arrive rounded-[20px] bg-surface p-5 grid content-start gap-4 min-w-0 scroll-mt-20" style={{ "--delay": `${Math.min(at, 8) * 50}ms` } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-3"><Sides link={l} me={compact ? null : me} /><Strength value={l.strength} /></div>
      <div className="grid gap-2.5 min-w-0">
        <h3 className="font-display font-[800] text-[18px] tracking-[-0.025em] leading-tight [overflow-wrap:anywhere]">{l.way === "intro" ? l.title : <Link href={`/record/${l.other.handle}`} className="hover:underline underline-offset-2">{l.title}</Link>}</h3>
        <div className="flex gap-1.5 flex-wrap">
          <span className={`${CHIP} bg-brand-soft text-brand-ink`}><Icon name={KIND_ICON[l.kind]} size={13} />{KIND_WORDS[l.kind].title}</span>
          <span className="sr-only">{WAY[l.way]}</span>{/* the title and the line between the marks say it to sight */}
          <span className={`${CHIP} bg-sunk text-ink-2`} title="Who sees this"><Icon name={seen === "Only you" ? "lock" : "eye"} size={13} /><span className="sr-only">Seen by: </span>{seen}</span>
          {l.ledTo.map((t) => <span key={t} className={`${CHIP} bg-verified-room text-verified-deep`}><Icon name="check" size={12} />{LED[t] ?? "Led to a deal"}</span>)}
        </div>
      </div>
      <ul className="grid gap-2 text-[14px] leading-[1.45]">{l.reasons.slice(0, 3).map((r, i) => (
        <li key={i} className="flex gap-2.5"><span aria-hidden className="grid place-items-center size-[18px] mt-px shrink-0 rounded-[6px] bg-brand-soft text-brand-ink"><Icon name="check" size={11} /></span><span className={i === 0 ? "font-semibold text-ink" : "text-ink-2"}>{r.says}</span></li>
      ))}</ul>
      {compact ? l.way !== "intro" && l.way !== "via" && <Link className="text-[13px] font-semibold underline underline-offset-2 w-fit" href={`/inbox?with=${l.other.handle}`}>Message</Link>
        : <LinkActions l={l} targets={targets} gate={gate} outside={outside} />}
    </article>
  );
}
