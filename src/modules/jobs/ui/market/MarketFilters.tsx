// The filter bar (prototype · FilterBar + LensTabs): words in one box; lenses, states and how it pays as chips that apply the moment
// they are tapped; what is on shown as chips that take themselves off; price, deadline, society and order in one "More filters".
// Every chip is a real URL, so the bar works with no script; only the words and the price range need a form.

import Form from "next/form";
import Link from "next/link";
import { Input } from "@/ui/prim";
import { Chip, StateMark, cx } from "@/ui/proto";
import { cryptoOn, currenciesOn } from "@/core/rail-words";

type SP = Record<string, string | undefined>;
type Opt = { id: string; name: string };

export const SORTS = [["newest", "Newest"], ["oldest", "Open longest"], ["price_desc", "Price, high first"], ["price_asc", "Price, low first"], ["deadline", "Deadline, soonest"]] as const;
const STATES = ["open", "accepted", "delivered", "confirmed", "paid", "disputed"];
const PAYS = [["", "Any"], ["fiat", "Bank or card"], ["usdc", "USDC"]] as const;
const WITHIN = [7, 30, 90] as const;

const isoIn = (days: number) => new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 flex-wrap items-center min-w-0">
      <span className="text-[12px] font-semibold text-ink-3 w-full md:w-auto md:min-w-[64px] shrink-0">{label}</span>
      {children}
    </div>
  );
}

/** Keeps every other filter when one form is sent. */
function Keep({ sp, except }: { sp: SP; except: string[] }) {
  return <>{Object.entries(sp).filter(([k, v]) => v && !except.includes(k) && k !== "cursor").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</>;
}

export function MarketFilters({ sp, priceCur, fields, rooms, societyId, member, total, qs, right }: {
  sp: SP; /** the currency a price range is read in */ priceCur: string; fields: Opt[]; rooms: Opt[]; societyId?: string; member: boolean; total: number; qs: (extra: SP) => string; right?: React.ReactNode;
}) {
  const sort = sp.sort ?? "newest";
  const lensOff = !sp.fits && !sp.recut && !sp.q && !sp.field && !sp.min && !sp.max && !sp.cur && !sp.due && !sp.pay && !societyId && (sp.state ?? "open") === "open";
  const lenses: [string, SP, boolean][] = [
    ["All open", {}, lensOff && sort === "newest"],
    ...(member ? [["Fits my record", { fits: "1" }, sp.fits === "1"] as [string, SP, boolean]] : []),
    ["Closing soon", { sort: "deadline" }, sp.sort === "deadline"],
    ["Newly posted", { sort: "newest" }, sp.sort === "newest"],
    ["Highest paid", { sort: "price_desc" }, sp.sort === "price_desc"],
    ["Re-cut", { recut: "1" }, sp.recut === "1"],
  ];
  const fieldName = sp.field ? fields.find((f) => f.id === sp.field)?.name ?? sp.field : null;
  const roomName = societyId ? rooms.find((r) => r.id === societyId)?.name ?? "a society" : null;
  // what is on, each a chip that takes itself off
  const on: [string, SP][] = [
    ...(sp.q ? [[`“${sp.q}”`, { q: undefined }] as [string, SP]] : []),
    ...(fieldName ? [[fieldName, { field: undefined }] as [string, SP]] : []),
    ...(roomName ? [[roomName, { society: undefined }] as [string, SP]] : []),
    ...(sp.min || sp.max ? [[`${priceCur} ${sp.min && sp.max ? `${sp.min} to ${sp.max}` : sp.min ? `from ${sp.min}` : `up to ${sp.max}`}`, { min: undefined, max: undefined }] as [string, SP]] : []),
    ...(sp.cur ? [[`in ${sp.cur}`, { cur: undefined, min: undefined, max: undefined }] as [string, SP]] : []),
    ...(sp.due ? [[`due by ${sp.due}`, { due: undefined }] as [string, SP]] : []),
    ...(sp.fits ? [["my fields", { fits: undefined }] as [string, SP]] : []),
    ...(sp.recut ? [["posted again", { recut: undefined }] as [string, SP]] : []),
  ];
  const anyOn = on.length > 0 || !!sp.pay || (!!sp.state && sp.state !== "open") || !!sp.sort;
  const moreOn = !!(sp.min || sp.max || sp.cur || sp.due || societyId || (sp.sort && !["deadline", "newest", "price_desc"].includes(sp.sort)));
  const off = (extra: SP) => qs({ ...extra, cursor: undefined });

  return (
    <section className="grid gap-4 rounded-[28px] bg-surface p-4 md:p-6 min-w-0" aria-label="Filters">
      <Form action="/market" scroll={false} className="flex gap-2 items-center min-w-0" role="search">{/* keyed so a removed filter empties its box (QA row 10) */}
        <Keep sp={sp} except={["q"]} />
        <Input key={`q:${sp.q ?? ""}`} name="q" type="search" defaultValue={sp.q ?? ""} placeholder="Search jobs" maxLength={120} aria-label="Search the market" className="flex-1 min-w-0" />
        <button type="submit" className="shrink-0 rounded-full bg-sunk hover:bg-line px-5 h-11 text-[14px] font-semibold">Search</button>
      </Form>

      <Row label="Lenses">
        {lenses.map(([label, extra, active]) => <Chip key={label} href={label === "All open" ? "/market" : off(extra)} active={active}>{label}</Chip>)}
      </Row>
      <div className="flex gap-x-10 gap-y-4 flex-wrap">
      <Row label="State">
        {STATES.map((s) => { const active = (sp.state ?? "open") === s; return (
          <Link key={s} href={off({ state: s === "open" ? undefined : s })} scroll={false} aria-current={active ? "true" : undefined} className={cx("rounded-full p-0.5", active ? "ring-2 ring-ink" : "hover:ring-2 hover:ring-line")}><StateMark state={s} /></Link>
        ); })}
      </Row>
      <Row label="Pays in">
        {PAYS.filter(([v]) => v !== "usdc" || cryptoOn()).map(([v, l]) => <Chip key={v} href={off({ pay: v || undefined })} active={(sp.pay ?? "") === v}>{l}</Chip>)}
      </Row>
      </div>

      <details data-menu className="group rounded-[20px] border border-line" open={moreOn || undefined}>
        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center justify-between gap-3 px-4 h-11 text-[13.5px] font-semibold">
          <span>More filters <span className="font-normal text-ink-3">· currency, price, deadline{rooms.length > 0 ? ", society" : ""}, order</span></span>
          <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
        </summary>
        <div className="grid gap-4 px-4 pb-4">
          {/* amounts in different currencies never compare: a price range is read in one, and a price order ranks each currency on its own */}
          <Row label="Currency">
            <Chip href={off({ cur: undefined })} active={!sp.cur}>Any</Chip>
            {currenciesOn().map((c) => <Chip key={c} href={off({ cur: c })} active={sp.cur === c}>{c}</Chip>)}
          </Row>
          <Form action="/market" scroll={false} className="flex gap-2 items-end flex-wrap" aria-label="Price range">
            <Keep sp={sp} except={["min", "max", "cur"]} />
            <input type="hidden" name="cur" value={priceCur} />
            <span className="text-[12px] font-semibold text-ink-3 w-full md:w-auto md:min-w-[64px] md:self-center">Price, {priceCur}</span>
            <Input key={`min:${sp.min ?? ""}`} name="min" defaultValue={sp.min ?? ""} placeholder="from" inputMode="decimal" aria-label="Lowest price" className="!w-[120px]" />
            <Input key={`max:${sp.max ?? ""}`} name="max" defaultValue={sp.max ?? ""} placeholder="up to" inputMode="decimal" aria-label="Highest price" className="!w-[120px]" />
            <button type="submit" className="rounded-full bg-sunk hover:bg-line px-4 h-11 text-[13.5px] font-semibold">Set price</button>
          </Form>
          <Row label="Due within">
            {WITHIN.map((d) => { const v = isoIn(d); return <Chip key={d} href={off({ due: v })} active={sp.due === v}>{d} days</Chip>; })}
            <Chip href={off({ due: undefined })} active={!sp.due}>Any time</Chip>
          </Row>
          {rooms.length > 0 && (
            <Row label="Society">
              <Chip href={off({ society: undefined })} active={!societyId}>Any</Chip>
              {rooms.map((r) => <Chip key={r.id} href={off({ society: r.id })} active={societyId === r.id}>{r.name}</Chip>)}
            </Row>
          )}
          <Row label="Order">
            {SORTS.map(([v, l]) => <Chip key={v} href={off({ sort: v === "newest" ? undefined : v })} active={sort === v}>{l}</Chip>)}
          </Row>
          {sort.startsWith("price") && !sp.cur && <p className="text-[12.5px] text-ink-3">By price within each currency, {priceCur} first; pick a currency to rank one alone.</p>}
        </div>
      </details>

      <div className="flex gap-2 flex-wrap items-center min-w-0" role="group" aria-label="What is on">
        <span className="font-display font-[800] text-[17px] tracking-[-0.02em] mr-1">{total} {total === 1 ? "job" : "jobs"}</span>
        {on.map(([label, extra]) => (
          <Link key={label} href={off(extra)} scroll={false} className="inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full bg-ink text-paper text-[12.5px] font-semibold max-w-full">
            <span className="truncate">{label}</span><span aria-hidden>×</span><span className="sr-only">(take off)</span>
          </Link>
        ))}
        {anyOn && <Link href="/market" scroll={false} className="underline text-[13px] font-semibold ml-1">Clear all</Link>}
        {right && <div className="ml-auto">{right}</div>}
      </div>
    </section>
  );
}
