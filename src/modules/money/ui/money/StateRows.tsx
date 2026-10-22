// The four states on Money, each with the jobs behind its figure: a row of tiles, then how many more there are and the door to them all.
import Link from "next/link";
import { H } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import type { MoneyStates } from "../../state-queries";
import { MONEY_STATES } from "../../queries";
import { STATE_META, stateTiles } from "./reasons";
import { Figs, TileGrid } from "./Tiles";
import { stateBy } from "./Stands";
import { plural } from "./tones";

export function StateRows({ d, s }: { d: MoneyBoard; s: MoneyStates }) {
  return (
    <div className="grid gap-8">
      {MONEY_STATES.map((k) => {
        const m = STATE_META[k]; const st = s.states[k];
        return (
          <section key={k} id={`state-${k}`} aria-labelledby={`state-${k}-h`} className="grid gap-3 scroll-mt-20">
            <H sub={m.why} right={<span className="inline-flex items-baseline gap-2.5"><Figs by={stateBy(d, s, k)} order={d.currencies} size={24} tone={m.tone.deep} /><span className="text-[13px] text-ink-3">{plural(st.n, "job")}</span></span>}>
              <span id={`state-${k}-h`}>{m.name}</span>
            </H>
            {st.rows.length === 0 ? <div className="rounded-[20px] bg-sunk px-5 py-4 text-[13.5px] text-ink-2">Nothing {m.name.toLowerCase()}. {m.fact}</div>
              : <TileGrid tiles={stateTiles(k, st.rows)} fields={s.fields} />}
            {st.n > st.rows.length
              ? <Link href={`/money/${k}`} className="justify-self-start text-[13px] text-ink-2 underline underline-offset-2">and {st.n - st.rows.length} more behind this figure</Link>
              : st.n > 0 && <Link href={`/money/${k}`} className="justify-self-start text-[13px] text-ink-2 underline underline-offset-2">Open the jobs behind it</Link>}
          </section>
        );
      })}
    </div>
  );
}
