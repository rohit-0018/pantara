// The filter row (prototype · FilterBar + LensTabs): words, field, society, price, due date and sort in one GET form, then the lenses,
// the states and how it pays as one-tap links over the same query. Every link is a real URL, so it works with no script.
import Link from "next/link";
import { Input, Select } from "@/ui/prim";
import { Chip, StateMark, cx } from "@/ui/proto";

type SP = Record<string, string | undefined>;
type Opt = { id: string; name: string };

export const SORTS = [["newest", "Newest"], ["oldest", "Open longest"], ["price_desc", "Price, high first"], ["price_asc", "Price, low first"], ["deadline", "Deadline, soonest"]] as const;
const STATES = ["open", "accepted", "delivered", "confirmed", "paid", "disputed"];
const PAYS = [["", "any"], ["fiat", "bank/card"], ["usdc", "USDC"]] as const;

export function MarketFilters({ sp, fields, rooms, societyId, member, filtered, qs, total }: {
  sp: SP; fields: Opt[]; rooms: Opt[]; societyId?: string; member: boolean; filtered: boolean; qs: (extra: SP) => string; total: number;
}) {
  const sort = sp.sort ?? "newest";
  const lenses: [string, SP, boolean][] = [
    ["All open", {}, !filtered && sort === "newest"],
    ["Closing soon", { sort: "deadline" }, sp.sort === "deadline"],
    ["Newly posted", { sort: "newest" }, sp.sort === "newest"],
    ...(member ? [["Fits my record", { fits: "1" }, sp.fits === "1"] as [string, SP, boolean]] : []),
    ["Highest paid", { sort: "price_desc" }, sp.sort === "price_desc"],
    ["Re-cut", { recut: "1" }, sp.recut === "1"],
  ];
  const clear = filtered || !!(sp.sort || sp.fits || sp.state || sp.pay);
  return (
    <section className="grid gap-3" aria-label="Filters">
      <form method="get" className="grid grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-end">
        <div className="col-span-2 md:col-span-1"><Input name="q" defaultValue={sp.q ?? ""} placeholder="Words in the title or description" maxLength={120} aria-label="Search" /></div>
        <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
        {rooms.length > 0 && <Select name="society" defaultValue={societyId ?? ""} aria-label="Society"><option value="">Any society</option>{rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>}
        <Input name="min" defaultValue={sp.min ?? ""} placeholder="Min price" inputMode="decimal" aria-label="Minimum price" />
        <Input name="max" defaultValue={sp.max ?? ""} placeholder="Max price" inputMode="decimal" aria-label="Maximum price" />
        <Input name="due" type="date" defaultValue={sp.due ?? ""} aria-label="Due before" />
        <Select name="sort" defaultValue={sort} aria-label="Sort">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        {/* the state, payment and lens stay on when the form is applied */}
        {sp.state && <input type="hidden" name="state" value={sp.state} />}{sp.pay && <input type="hidden" name="pay" value={sp.pay} />}
        {sp.fits && <input type="hidden" name="fits" value={sp.fits} />}{sp.recut && <input type="hidden" name="recut" value={sp.recut} />}
        <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold col-span-2 md:col-span-1" type="submit">Apply</button>
      </form>

      <div className="flex gap-2 flex-wrap items-center text-[12.5px]">
        {/* Figure 9 lenses: one tap each, over the same query */}
        <span className="text-ink-3 font-semibold mr-1">Lenses:</span>
        {lenses.map(([label, extra, on]) => <Chip key={label} href={label === "All open" ? "/market" : qs({ ...extra, cursor: undefined })} active={on}>{label}</Chip>)}
      </div>
      <div className="flex gap-2 flex-wrap items-center text-[12.5px]">
        <span className="text-ink-3 font-semibold mr-1">State:</span>
        {STATES.map((s) => { const on = (sp.state ?? "open") === s; return (
          <Link key={s} href={qs({ state: s, cursor: undefined })} aria-current={on ? "true" : undefined} className={cx("rounded-full p-0.5", on ? "ring-2 ring-ink" : "hover:ring-2 hover:ring-line")}><StateMark state={s} /></Link>
        ); })}
        <span className="text-ink-3 font-semibold ml-2 mr-1">Pays in:</span>
        {PAYS.map(([v, l]) => <Chip key={v} href={qs({ pay: v || undefined, cursor: undefined })} active={(sp.pay ?? "") === v}>{l}</Chip>)}
        {clear && <Link href="/market" className="underline ml-2 font-semibold">Clear</Link>}
        <span className="ml-auto text-ink-3 font-mono">{total} {total === 1 ? "job" : "jobs"}</span>
      </div>
    </section>
  );
}
