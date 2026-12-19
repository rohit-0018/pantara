// The outcomes library (Checklist Part 5 item 72): for every kind of work, what it really cost, how long it took, which checks passed, what
// result it got and who did it best, from finished work on Pantara without names. And what worked for this business, from its own receipts.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { libraryLines, whatWorked } from "@/modules/outcomes/queries";

export const metadata = { title: "Outcomes library" };

const DOER: Record<string, string> = { people: "People on the Market", ai: "Pantara AI", in_house: "In-House" };

export default async function OutcomesLibrary() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/prices/outcomes");
  const [lines, worked] = await Promise.all([libraryLines(), whatWorked(actor)]);
  const fieldLines = lines.filter((l) => !l.typeCode);
  return (
    <div className="grid gap-5 pt-2 max-w-[1000px]">
      <Link href="/prices" className="text-[13px] text-ink-2 hover:underline justify-self-start">← Prices</Link>
      <header className="grid gap-2.5">
        <h1 className="font-display font-[800] text-[28px] leading-[1.05] tracking-[-0.03em] text-ink">Outcomes library</h1>
        <p className="text-[13.5px] text-ink-2">What each kind of work really cost, how long it took, which checks passed and what it got, from finished work on Pantara. No business is named. A figure needs three finished jobs before it is shown. The Studio prices from it, Pantara AI shortlists from it, and Ideas suggest from it.</p>
      </header>
      {worked.length > 0 && (
        <section aria-label="What worked for you" className="grid gap-2">
          <h2 className="text-[16px] font-semibold">What worked for you</h2>
          <ul className="grid gap-1 text-[13px]">{worked.map((w) => <li key={w.id} className="text-ink-2">{w.field}{w.doer === "ai" ? " by Pantara AI" : w.doer === "in_house" ? " In-House" : ""}: {w.kind === "website" ? `website check ${w.before}/100 → ${w.after}/100` : `${w.before} → ${w.after}${w.unit ? ` ${w.unit}` : ""}`}{w.href && <> · <Link href={w.href} className="underline underline-offset-2">receipt</Link></>}</li>)}</ul>
        </section>
      )}
      {fieldLines.length === 0 ? <p className="text-[13.5px] text-ink-2">Nothing is finished yet. Each confirmed job adds to it, without names.</p> : (
        <div className="overflow-x-auto rounded-[14px] border border-line">
          <table className="w-full text-[12.5px] min-w-[760px]">
            <thead className="bg-paper text-ink-3 text-left"><tr><th className="px-3 py-2 font-semibold">Kind of work</th><th className="px-3 py-2 font-semibold">Who did it</th><th className="px-3 py-2 font-semibold">Finished</th><th className="px-3 py-2 font-semibold">Typical cost</th><th className="px-3 py-2 font-semibold">Took</th><th className="px-3 py-2 font-semibold">Checks passed</th><th className="px-3 py-2 font-semibold">Result after</th><th className="px-3 py-2 font-semibold">Did it best</th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={`${l.fieldId}|${l.typeCode}|${l.doer}|${l.currency}`} className="border-t border-line align-top">
                  <td className={`px-3 py-2 ${l.typeCode ? "pl-6 text-ink-2" : "font-semibold text-ink"}`}>{l.typeCode ? l.type ?? l.typeCode : l.field}</td>
                  <td className="px-3 py-2 text-ink-2">{DOER[l.doer]}{l.currency ? ` · ${l.currency}` : ""}</td>
                  <td className="px-3 py-2 text-ink-2 tabular-nums">{l.n}</td>
                  {l.thin ? <td colSpan={5} className="px-3 py-2 text-ink-3">Too few to say: needs 3</td> : <>
                    <td className="px-3 py-2 text-ink-2 tabular-nums">{l.costP50 === null ? "·" : l.doer === "ai" ? `${l.costP50} credits` : fmt(l.costP50, l.currency)}</td>
                    <td className="px-3 py-2 text-ink-2 tabular-nums">{l.daysP50 === null ? "·" : `${l.daysP50} day${l.daysP50 === 1 ? "" : "s"}`}</td>
                    <td className="px-3 py-2 text-ink-2 tabular-nums">{l.checksPct === null ? "·" : `${l.checksPct}%`}</td>
                    <td className="px-3 py-2 text-ink-2">{l.resultDeltaP50 === null ? (l.resultsN ? `${l.resultsN} measured` : "·") : `${l.resultDeltaP50 > 0 ? "+" : ""}${l.resultDeltaP50}${l.resultUnit === "out of 100" ? " points" : l.resultUnit ? ` ${l.resultUnit}` : ""} (${l.resultsN})`}</td>
                    <td className="px-3 py-2 text-ink-2">{l.best.length ? l.best.slice(0, 3).join(", ") : "·"}</td>
                  </>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
