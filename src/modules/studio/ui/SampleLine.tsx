// Where a row's suggested price came from, said on the row (SPEC §The Studio · U3): the jobs it came from, linked, every time.
import Link from "next/link";
import { fmt } from "@/core/money";
import type { Priced } from "../acts/plan";

/** The jobs a row's price came from, named every time (SPEC §The Studio · U3): the codes link to the jobs themselves. */
function Codes({ sample }: { sample: string[] }) {
  if (!sample.length) return null;
  return <>{sample.slice(0, 3).map((c, i) => <span key={c}>{i > 0 && ", "}<Link href={`/jobs/${c}`} className="underline underline-offset-2">{c}</Link></span>)}{sample.length > 3 && ` and ${sample.length - 3} more`}</>;
}

/** Where a row's suggested price came from, in words: its own type, its field when the type is thin, or too few to say. */
export function SampleLine({ priced, currency, fieldName, hasPrice = false }: { priced: Priced; currency: string; fieldName: string; /** the row carries a figure: then it is the member's own, and the line says so rather than "no price" beside a price (26 C-6) */ hasPrice?: boolean }) {
  // the owner 2026-12-08 (no explainer text): what the guide is in a few words, a figure where there is one, and the jobs behind it
  const jobs = (n: number) => `${n} settled`;
  const where = priced.basis === "field" ? ` in ${fieldName}` : priced.basis === "library" ? ` in the outcomes library (all time, in ${fieldName})` : "";
  const box = "flex items-center gap-x-2 gap-y-1 flex-wrap rounded-[12px] bg-sunk px-3 py-2 text-[12.5px] text-ink-2";
  const label = <b className="font-semibold text-ink">Price guide</b>;
  if (priced.thin) return (
    <span className={box}>{label}<span>{priced.n === 0 ? "none yet" : <>only {jobs(priced.n)}{where}, needs 3 · <Codes sample={priced.sample} /></>}</span>{hasPrice && <span className="text-ink-3">· your own figure</span>}</span>
  );
  const figure = priced.p50 ? fmt(BigInt(priced.p50), currency) : "";
  return (
    <span className={box}>
      {label}
      <span><b className="font-semibold text-ink tabular-nums">{figure}</b> median of {jobs(priced.n)}{where}{priced.basis === "field" && priced.typeN ? ` (${priced.typeN} of this type)` : ""}</span>
      {priced.sample.length > 0 && <span>· <Codes sample={priced.sample} /></span>}
    </span>
  );
}

