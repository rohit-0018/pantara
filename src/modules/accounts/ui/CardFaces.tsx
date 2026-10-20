// The faces of a person's cards, shared by the record page (PersonCard, flips) and Settings (the preview of your own). Server-safe: no state.
import { SOCIAL_ITEMS, type SocialCard } from "../cards";

export const WORK_HUE = { solid: "var(--color-d-pr)", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" };
export const SOCIAL_HUE = { solid: "var(--color-d-ds)", room: "var(--color-d-ds-room)", deep: "var(--color-d-ds-deep)" };

/** The social side as chips under plain labels; "In a line" leads as a sentence. Only the items handed in are drawn. */
export function SocialFace({ card, empty = "Nothing on this side yet.", who }: { card: Partial<SocialCard>; empty?: string; /** the owner's preview: who reads each item */ who?: Record<string, string> }) {
  const items = SOCIAL_ITEMS.filter((i) => { const v = card[i.key]; return Array.isArray(v) ? v.length > 0 : !!v; });
  if (items.length === 0) return <p className="text-[13.5px] text-ink-2">{empty}</p>;
  return (
    <div className="grid gap-3">
      {card.line && <p className="text-[15px] leading-[1.4] font-semibold">{card.line}{who && <Who w={who.line} />}</p>}
      {items.filter((i) => i.key !== "line").map((i) => {
        const v = card[i.key]!;
        return (
          <div key={i.key} className="grid gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">{i.label}{who && <Who w={who[i.key]} />}</span>
            {Array.isArray(v) ? (
              <ul className="flex flex-wrap gap-1.5">{v.map((x) => <li key={x} className="rounded-full bg-surface border border-line px-2.5 py-1 text-[13px]">{x}</li>)}</ul>
            ) : <span className="text-[14px]">{v}</span>}
          </div>
        );
      })}
    </div>
  );
}

const Who = ({ w }: { w?: string }) => w ? <span className="ml-2 normal-case tracking-normal font-semibold text-[11px] text-ink-2 whitespace-nowrap">· {w}</span> : null;
