// Where it all is: one quantity in five states, per currency. The five direction sets partition every hold that is still in play
// or settled, so each band is as wide as its share and the bands make a whole (legacy MoneyMap). Never one bar across currencies.
import { H, StackBar, Money, Empty } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import { TONE, WHERE_LABEL, plural } from "./tones";

export function WhereItIs({ d }: { d: MoneyBoard }) {
  return (
    <section className="grid gap-4">
      <H sub="One quantity in five states. Each band is as wide as its share of everything in play, in its own currency.">Where it all is</H>
      {d.where.length === 0 ? (
        <Empty title="No money is in play yet">Nothing is waiting on funding, held, received or paid out. The moment a job of yours is accepted, this is where the money sits and what it is waiting on.</Empty>
      ) : d.where.map((w) => (
        <div key={w.currency} className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-4">
          {d.where.length > 1 && <span className="text-[12.5px] font-semibold text-ink-2">In {w.currency}</span>}
          <StackBar height={40} legend={false} parts={w.parts.map((p) => ({ label: WHERE_LABEL[p.key].label, value: Number(p.value) / 100 /* major units, so the bar's hover title reads in money */, hue: TONE[p.key].solid }))} />
          <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
            {w.parts.map((p) => (
              <div key={p.key} className="grid gap-1 content-start pl-3 min-w-0" style={{ boxShadow: `inset 3px 0 0 ${TONE[p.key].solid}` }}>
                <span className="text-[13px] font-semibold">{WHERE_LABEL[p.key].label}</span>
                <Money minor={p.value} currency={w.currency} size={20} weight={800} tone={TONE[p.key].deep} />
                <span className="text-[11.5px] text-ink-3 leading-[1.4]">{WHERE_LABEL[p.key].why} · {plural(p.n, "job")}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
