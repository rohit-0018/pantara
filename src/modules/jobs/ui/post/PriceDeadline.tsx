"use client";
// Step 3, the price and the deadline (the user, 2026-12-01: a better form, then "use consistent input bars"). The price and its currency
// as the house input and choosing bar side by side, Pantara's fee said under the price as it is typed. What the same work settled at here is drawn, not
// only said: the middle half of its settled prices as a band, the middle price marked and the price typed so far placed on it, with the
// middle price a press away. The deadline has the common ones a press away too. Inputs keep their names (price, currency, deadline,
// competition); the price is held by the desk around it, which can fill it from the typical price.
import { useRef, useState } from "react";
import { Amount } from "@/ui/Approx";
import { Field, Input, Select } from "@/ui/prim";
import { fmt, toMinor, takeRateSays } from "@/core/money";
import type { TypicalRow } from "../../queries";

const UNIT: Record<string, string> = { GBP: "pounds", EUR: "euros", USD: "dollars", USDC: "USDC" };
const SOON: [string, number][] = [["In a week", 7], ["Two weeks", 14], ["A month", 30]];

/** A wall time `days` from now at 17:00, as a datetime-local input takes it (the member's own zone, as the field says). */
const inDays = (days: number) => {
  const d = new Date(); d.setDate(d.getDate() + days); d.setHours(17, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** The settled middle half as a band, the middle price marked, the typed price placed on the same line. */
function Band({ row, price, currency }: { row: TypicalRow; price: bigint | null; currency: string }) {
  const p25 = Number(row.p25), p50 = Number(row.p50), p75 = Number(row.p75), you = price !== null ? Number(price) : null;
  const lo = Math.min(p25, you ?? p25) * 0.7, hi = Math.max(p75, you ?? p75) * 1.25, at = (v: number) => `${((v - lo) / Math.max(1, hi - lo)) * 100}%`;
  return (
    <div aria-hidden className="grid gap-1.5 pt-1">
      <div className="relative h-8">
        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-line" />
        <span className="absolute top-1/2 -translate-y-1/2 h-3 rounded-full bg-[color-mix(in_srgb,var(--color-verified)_35%,var(--color-surface))]" style={{ left: at(p25), width: `calc(${at(p75)} - ${at(p25)})` }} />
        <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-5 w-[3px] rounded-full bg-verified" style={{ left: at(p50) }} />
        {you !== null && you > 0 && <span className="post-you absolute top-0 -translate-x-1/2 grid justify-items-center" style={{ left: at(you) }}><span className="h-8 w-[2px] rounded-full bg-ink" /></span>}
      </div>
      <div className="relative h-4 text-[11.5px] text-ink-3 tabular-nums">
        <span className="absolute -translate-x-1/2" style={{ left: at(p25) }}>{fmt(row.p25!, currency)}</span>
        <span className="absolute -translate-x-1/2" style={{ left: at(p75) }}>{fmt(row.p75!, currency)}</span>
      </div>
    </div>
  );
}

export function PriceDeadline({ price, onPrice, currency, currencies, typical, onUse, deadline, code, rushed, onSet }: {
  price: string; onPrice: (p: string) => void; currency?: string; currencies: readonly string[];
  /** what this field (or kind of job) settled at here, in this currency, or null before a field is picked */ typical: { row: TypicalRow | null; of: string } | null;
  onUse: (minor: string) => void; deadline?: string | null; /** the job's code on edit: a competition is set only when posting */ code?: string;
  /** a big price due within a week: said as a warning */ rushed: boolean; /** a value set from code (a deadline chip): read the form again */ onSet: () => void;
}) {
  const [cur, setCur] = useState(currency ?? "GBP");
  const when = useRef<HTMLInputElement>(null);
  const minor = toMinor(price.replace(/,/g, "").trim());
  // what the buyer pays on top, as it is typed (Take-Rate §3 display); a USDC job is held by the escrow under the old fee until its rail changes
  const fee = cur !== "USDC" && minor !== null && minor > 0n ? takeRateSays(minor, cur) : null;
  const row = typical?.row?.p50 ? typical.row : null;
  const setWhen = (v: string) => { if (when.current) { when.current.value = v; onSet(); } };
  return (
    <div className="grid gap-5">
      <div className="grid sm:grid-cols-[minmax(0,1fr)_180px] gap-4 items-start">
        <Field label="Price" hint={fee ? `${fee}.` : `In ${UNIT[cur] ?? cur}: 1250 or 1250.50. Pantara's fee is paid on top: 12% of the first 10,000, 6% above.`}>
          <Input name="price" value={price} onChange={(e) => onPrice(e.target.value)} inputMode="decimal" required placeholder="0" autoComplete="off" />
        </Field>
        <Field label="Currency"><Select name="currency" value={cur} onChange={(e) => setCur(e.target.value)}>{currencies.map((c) => <option key={c}>{c}</option>)}</Select></Field>
      </div>
      {/* not a live region: the suggestion was read out alongside a refusal as if it were the error (25 X-4) */}
      <div className="grid gap-2 rounded-[16px] px-4 py-3.5 shadow-[inset_0_0_0_1px_var(--color-line)]">
        {!typical ? <p className="text-[13px] text-ink-2">Pick a field in step 1 and what that work settled at here shows up.</p>
          : row ? <>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <p className="text-[13px] text-ink-2 max-w-[52ch]"><b className="text-ink">{typical.of}</b> settles at <b className="text-ink"><Amount minor={row.p50!} currency={cur} /></b> here, the middle half from {fmt(row.p25!, cur)} to {fmt(row.p75!, cur)}, across {row.n} jobs.</p>
              <button type="button" onClick={() => onUse(row.p50!)} className="post-add shrink-0">Use {fmt(row.p50!, cur)}</button>
            </div>
            <Band row={row} price={minor} currency={cur} />
          </> : <p className="text-[13px] text-ink-2">Too few settled {typical.of} jobs in {cur} to suggest a price ({typical.row?.n ?? 0} so far). Price it as you would quote it.</p>}
      </div>
      <div className="grid gap-2">
        <div className="max-w-[360px]"><Field label="Deadline (optional, in your own timezone)"><Input ref={when} name="deadline" type="datetime-local" defaultValue={deadline ?? ""} /></Field></div>
        <div className="flex flex-wrap items-center gap-2">
          {SOON.map(([l, d]) => <button key={l} type="button" onClick={() => setWhen(inDays(d))} className="post-idea">{l}</button>)}
          <button type="button" onClick={() => setWhen("")} className="post-idea">None</button>
        </div>
      </div>
      {/* a competition (0081): only when posting, never on an edit; a flat gold tint with ink, readable in both rooms */}
      {!code && (
        <label className="post-compete">
          <input type="checkbox" name="competition" />
          <span className="grid gap-0.5"><b className="text-[14px] text-ink">Make it a competition.</b><span className="text-[12.5px] text-ink-2">The price is the prize, paid in when you post. Companies enter until the deadline and you pick the winner, who gets the whole prize. Pantara&apos;s fee is on top.</span></span>
          <span aria-hidden className="post-compete-switch" />
        </label>
      )}
      {rushed && <p role="status" className="post-drop rounded-[14px] bg-disputed-room text-disputed-deep px-4 py-3 text-[13px] font-semibold">Under a week for a job this size: nobody may be able to take it before it expires.</p>}
    </div>
  );
}
