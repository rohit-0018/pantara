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
  const jobs = (n: number) => `${n} settled job${n === 1 ? "" : "s"}`;
  const yours = hasPrice ? "The price here is yours, not from settled work." : "Set a price as you would quote.";
  if (priced.thin) return (
    <span className="text-[11.5px] text-ink-3">{priced.n === 0 ? `Nothing of this type or in ${fieldName} has settled yet, so Pantara suggests no price. ${yours}` : <>Only {jobs(priced.n)} {priced.basis === "field" ? `in ${fieldName}` : "of this type"} (<Codes sample={priced.sample} />): a price needs three, so none is suggested. {yours}</>}</span>
  );
  const figure = priced.p50 ? fmt(BigInt(priced.p50), currency) : "";
  return (
    <span className="text-[11.5px] text-ink-3">
      {priced.basis === "field" ? <>Priced from {jobs(priced.n)} in {fieldName}, not this exact type{priced.typeN ? ` (only ${priced.typeN} of it)` : ""}: median {figure}</> : <>Median of {jobs(priced.n)} of this type: {figure}</>}
      {priced.sample.length > 0 && <> · <Codes sample={priced.sample} /></>}
    </span>
  );
}

