// What it costs to start and when it pays for itself (Checklist 28), the same on the plan page and the project page: the jobs with Pantara's
// fee (the plan's one total), the deposit, the first stock and the cash to get through the months before it breaks even; the profit on each
// item; the month it pays for itself. Each figure says whose it is: the founder's, a source's (linked), or assumed. A missing one is said.
import { fmt, toInputString } from "@/core/money";
import type { StartUpData } from "@/core/agent/turns";
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { setEconomicsAction } from "@/app/_actions/studio";
import { START_LABEL, MONEY_KEYS, type StartKey } from "../startup";

const ORDER: StartKey[] = ["price", "unitCost", "firstSales", "settledSales", "rampMonths", "rent", "otherMonthly", "deposit", "stock"];
const isMoney = (k: StartKey) => (MONEY_KEYS as readonly string[]).includes(k);
const monthYear = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

function Whose({ f }: { f?: StartUpData["figures"][StartKey] }) {
  if (!f) return <span className="text-ink-3">not given</span>;
  if (f.by === "founder") return <span className="text-ink-3">yours</span>;
  if (f.by === "source" && f.source) return <a href={f.source} target="_blank" rel="noreferrer" className="text-ink-3 underline underline-offset-2">source</a>;
  return <span className="text-ink-3">assumed: change it if it is not right</span>;
}

/** `paysBack`: the month it pays for itself as a date, worked out by the page (studio/startup paybackDate). */
export function StartMoney({ s, planId, paysBack, canEdit }: { s: StartUpData; planId: string; paysBack: Date | null; canEdit: boolean }) {
  const m = (v: string | bigint) => fmt(BigInt(v), s.currency);
  const f = s.figures;
  const item = s.item ?? "item";
  const parts: [string, string, StartKey | null][] = [["The jobs, with Pantara's fee", s.work, null], ["Rent deposit", s.deposit, "deposit"], ["First stock", s.stock, "stock"],
    ...(s.runwayMonths ? [[`Cash for the first ${s.runwayMonths === 1 ? "month" : `${s.runwayMonths} months`}, until it breaks even`, s.runway, null] as [string, string, null]] : [])];
  return (
    <section aria-labelledby="start-h" className="arrive rounded-[20px] border border-line bg-surface p-4 md:p-5 grid gap-3 min-w-0">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <h2 id="start-h" className="text-[14px] font-semibold text-ink">Cost to start</h2>
        <span className="font-display font-[800] text-[20px] tracking-[-0.03em] text-ink">{m(s.total)}</span>
      </div>
      <ul className="grid gap-1 text-[13px]">
        {parts.map(([label, v, k]) => (
          <li key={label} className="flex justify-between gap-3"><span className="text-ink-2">{label}{k && <> · <Whose f={f[k]} /></>}</span><span className="text-ink tabular-nums">{m(v)}</span></li>
        ))}
        <li className="text-[12px] text-ink-3">Rent and running costs: {f.rent ? `${m(f.rent.value)} rent` : "rent not given"}{f.otherMonthly ? ` and ${m(f.otherMonthly.value)} other costs` : ""} a month, in the cash above while it loses money.</li>
      </ul>
      <div className="grid gap-1 text-[13px] border-t border-line pt-3">
        {s.margin !== null
          ? <p className="text-ink">Each {item} sells at {m(f.price!.value)} and costs {m(f.unitCost!.value)} to make: <b>{m(s.margin)} profit</b>{s.marginPct !== null && ` (${s.marginPct}%)`}.</p>
          : <p className="text-ink-2">Say what one {item} sells for and costs to make, to see the profit on each.</p>}
        {s.settledProfit !== null && f.settledSales && <p className="text-ink-2">At {f.settledSales.value} a month once settled: {m(s.settledProfit)} profit a month after rent and running costs.</p>}
        {s.paybackMonth !== null
          ? <p className="text-ink"><b>Pays for itself in month {s.paybackMonth}</b> after opening{paysBack && `, about ${monthYear(paysBack)}`}.</p>
          : s.never ? <p className="text-ink">{s.never}</p> : s.margin !== null && <p className="text-ink-2">Say how many sell a month to see when it pays for itself.</p>}
        {s.missing.length > 0 && <p className="text-[12px] text-ink-3">Not given yet: {s.missing.join(", ")}.</p>}
      </div>
      {canEdit && (
        <details className="border-t border-line pt-3">
          <summary className="cursor-pointer text-[13px] font-semibold text-ink">Change the figures</summary>
          <ActForm action={setEconomicsAction} submit="Keep these figures" tone="dark" className="grid gap-2.5 pt-3">
            <input type="hidden" name="planId" value={planId} />
            <input type="hidden" name="was.item" value={s.item ?? ""} />
            <Field label="What you sell, in a few words"><Input name="item" defaultValue={s.item ?? ""} placeholder="cup of coffee" maxLength={80} /></Field>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {ORDER.map((k) => {
                const was = f[k] ? (isMoney(k) ? toInputString(f[k]!.value) : f[k]!.value) : "";
                return (
                  <Field key={k} label={`${START_LABEL[k][0]!.toUpperCase()}${START_LABEL[k].slice(1)}${isMoney(k) ? ` (${s.currency})` : ""}`}>
                    <><input type="hidden" name={`was.${k}`} value={was} /><Input name={`fig.${k}`} defaultValue={was} inputMode="decimal" /></>
                  </Field>
                );
              })}
            </div>
          </ActForm>
        </details>
      )}
    </section>
  );
}
