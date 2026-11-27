// Who has taken the project's bricks, each with their Trust Score and the average (client call 2026-11-24, 01:04:44).
import Link from "next/link";
import { Faced } from "@/ui/FaceName";
import { Icon } from "@/ui/icons";
import { card, cardHead, cardTitle } from "./card";

type Taker = { id: string; name: string; handle: string; face: Parameters<typeof Faced>[0]["face"]; bricks: number; score: number | null };

export function Takers({ people, average }: { people: Taker[]; average: { value: number; n: number } | null }) {
  if (!people.length) return null;
  return (
    <section aria-labelledby="pk-h" className={card}>
      <div className={cardHead}>
        <h2 id="pk-h" className={cardTitle}>Who has the bricks</h2>
        {average && <span className="inline-flex items-center gap-1 text-[12px] text-ink-3" title={`Average across ${average.n} compan${average.n === 1 ? "y" : "ies"} that show one to you`}><Icon name="shield" size={12} className="text-[color:var(--color-gold-ink)]" />Average Trust <b className="text-ink tabular-nums">{average.value}</b></span>}
      </div>
      <ul className="grid gap-2.5 text-[13px]">
        {people.map((c) => (
          <li key={c.id} className="flex items-center gap-2.5 min-w-0">
            <Link href={`/record/${c.handle}`} className="font-semibold text-ink line-clamp-2 break-words hover:underline min-w-0 flex-1" title={c.name}><Faced face={c.face}>{c.name}</Faced></Link>
            <span className="text-[11.5px] text-ink-3 shrink-0">{c.bricks} brick{c.bricks === 1 ? "" : "s"}</span>
            {c.score !== null && <span className="shrink-0 rounded-full bg-sunk px-2 h-[22px] inline-flex items-center gap-1 text-[11px] font-semibold text-ink-2">Trust <b className="text-ink tabular-nums">{c.score}</b></span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
