// The filter bar (prototype · FilterBar): ONE row. What is on as dark pills that take themselves off; every other filter a compact chip
// that opens only its own options (field with counts, state, the poster, how it pays, its shape, your rooms, and currency, price and deadline under
// More); the count and the order at the end. Every option is a real URL and every menu a <details>, so the bar works with no script.
import Form from "next/form";
import Link from "next/link";
import { Fragment } from "react";
import { Input } from "@/ui/prim";
import { StateMark, cx } from "@/ui/proto";
import { cryptoOn, currenciesOn } from "@/core/rail-words";
import { MenuRow } from "./MenuRow";

type SP = Record<string, string | undefined>;
type Opt = { id: string; name: string };

export const SORTS = [["newest", "Newest"], ["oldest", "Open longest"], ["price_desc", "Highest paid"], ["price_asc", "Lowest paid"], ["deadline", "Soonest due"]] as const;
const STATES = ["open", "accepted", "delivered", "confirmed", "paid", "disputed"];
const PAYS = [["", "Anything"], ["fiat", "Bank or card"], ["usdc", "USDC"]] as const;
export const SHAPES = [["", "Every shape"], ["project", "Inside a project"], ["solo", "Stands alone"], ["ready", "Waits on nothing"]] as const;
const WITHIN = [7, 30, 90] as const;

const isoIn = (days: number) => new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);

/** Keeps every other filter when one form is sent. */
function Keep({ sp, except }: { sp: SP; except: string[] }) {
  return <>{Object.entries(sp).filter(([k, v]) => v && !except.includes(k) && k !== "cursor").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</>;
}

const PILL = "inline-flex items-center gap-2 h-[38px] px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap";

/** The bar as a column (`stack`): every chip, menu, pill and the search box takes the column's width, a menu opens under its own chip at that
 *  width, and at the foot the count sits beside the order, with saving the search on a row of its own. */
const STACK = "grid gap-2 min-w-0 [&>*]:w-full [&>*]:max-w-full [&>details]:relative [&>details>summary]:w-full [&>details>summary]:justify-between [&>details>div]:!w-full [&>details>div]:!left-0 [&>details>div]:!right-0 [&>form_input]:flex-1 [&>span:last-child]:!ml-0 [&>span:last-child]:!grid [&>span:last-child]:grid-cols-[minmax(0,1fr)_auto] [&>span:last-child]:items-center [&>span:last-child>*:nth-child(n+3)]:col-span-2 [&>span:last-child_summary]:w-full [&>span:last-child_summary]:justify-between [&>span:last-child>details:nth-child(n+3)>div]:!w-full";

/** One chip and the options it opens. `right`: the menu opens leftward, for the chips at the row's end. */
function Menu({ label, children, right, quiet, wide }: { label: React.ReactNode; children: React.ReactNode; right?: boolean; quiet?: boolean; wide?: boolean }) {
  return (
    <details data-menu className="group sm:relative">
      <summary className={cx(PILL, "list-none [&::-webkit-details-marker]:hidden cursor-pointer", quiet ? "bg-sunk text-ink-2 hover:bg-[color:var(--tint-brand)]" : "border border-line text-ink-2 hover:bg-[color:var(--tint-brand)] group-open:bg-[color:var(--tint-brand)]")}>
        {label}<span aria-hidden className="text-[10px] opacity-65 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className={cx("absolute z-30 mt-1.5 left-0 right-0 rounded-[14px] bg-surface p-1.5 grid gap-px max-h-[340px] overflow-y-auto border border-line", wide ? "sm:w-[340px]" : "sm:w-[248px]", right ? "sm:left-auto sm:right-0" : "sm:right-auto")}>
        {children}
      </div>
    </details>
  );
}

function Item({ href, on, children, count, hue, tick }: { href: string; on: boolean; children: React.ReactNode; count?: number; hue?: string; /** one of several that can be on together: a box that ticks */ tick?: boolean }) {
  return (
    <Link href={href} scroll={false} aria-current={on ? "true" : undefined} className={cx("flex items-center gap-2.5 min-h-[36px] px-2.5 rounded-[10px] text-[13px] font-medium", on ? "bg-brand text-[#1b1420]" : "hover:bg-[color:var(--tint-brand)]")}>
      {tick && <span aria-hidden className={cx("grid place-items-center w-4 h-4 rounded-[4px] border text-[11px] leading-none shrink-0", on ? "border-paper" : "border-line")}>{on ? "✓" : ""}</span>}
      {hue && <span aria-hidden className="w-2 h-2 rounded-[2px] shrink-0" style={{ background: hue }} />}
      <span className="flex-1 min-w-0 truncate">{children}{tick && <span className="sr-only">{on ? " (picked; press to take it off)" : " (press to add)"}</span>}</span>
      {count !== undefined && <span className={cx("font-mono text-[11.5px]", on ? "text-ink" : "text-ink-3")}>{count}</span>}
    </Link>
  );
}

const SCORES = ["40", "60", "80"] as const;

export function MarketFilters({ sp, priceCur, fields, rooms, societyId, member, more, total, qs, right, fieldCounts, dueSaid, searchClass, stack, industries = [], brackets = {} }: {
  /** the one industry list (client checklist, item 74.6): jobs by the poster's industry */ industries?: { id: string; name: string; subs: Opt[] }[];
  /** each field's bracket name, so the field menu reads by bracket (item 76) */ brackets?: Record<string, string>;
  /** one filter to a row, each as wide as its column, its menu under it at the same width: the Market's side column */ stack?: boolean;
  dueSaid?: string; /** classes for the bar's own search box: the Market hides it where its side column carries the wide one */ searchClass?: string;
  sp: SP; /** the currency a price range is read in */ priceCur: string; fields: (Opt & { hue_solid?: string; bracket_id?: string | null; retired_to?: string | null })[]; rooms: Opt[]; societyId?: string; member: boolean; total: number; qs: (extra: SP) => string; right?: React.ReactNode;
  /** the plan opens the further filters: payment terms, society and the poster's (Plans p2 "Market filters") */ more: boolean;
  /** how many jobs each field holds under every other filter that is on */ fieldCounts?: Map<string, number>;
}) {
  const sort = sp.sort ?? "newest";
  const off = (extra: SP) => qs({ ...extra, cursor: undefined });
  // several fields at once (?field=PR,SC): each one in the menu toggles itself, and each picked one is its own pill (walkthrough 2026-10-24 M7)
  const picked = (sp.field ?? "").split(",").map((f) => f.trim()).filter(Boolean);
  const nameOf = (id: string) => fields.find((f) => f.id === id)?.name ?? id;
  const toggled = (id: string) => { const next = picked.includes(id) ? picked.filter((f) => f !== id) : [...picked, id].slice(0, 12); return next.length ? next.join(",") : undefined; };
  const roomName = societyId ? rooms.find((r) => r.id === societyId)?.name ?? "a society" : null;
  const industryName = sp.industry ? industries.find((b) => b.id === sp.industry)?.name ?? industries.flatMap((b) => b.subs).find((x) => x.id === sp.industry)?.name ?? sp.industry : null;
  const shape = SHAPES.find(([v]) => v && v === sp.shape)?.[1];
  // what is on, each a pill that takes itself off
  const on: [string, SP][] = [
    ...(sp.q ? [[`“${sp.q}”`, { q: undefined }] as [string, SP]] : []),
    ...picked.map((id) => [nameOf(id), { field: toggled(id) }] as [string, SP]),
    ...(industryName ? [[`Posted from ${industryName}`, { industry: undefined }] as [string, SP]] : []),
    ...(sp.state && sp.state !== "open" ? [[`State: ${sp.state}`, { state: undefined }] as [string, SP]] : []),
    ...(sp.pay ? [[sp.pay === "usdc" ? "Paid in USDC" : "Paid by bank or card", { pay: undefined }] as [string, SP]] : []),
    ...(shape ? [[shape, { shape: undefined }] as [string, SP]] : []),
    ...(roomName ? [[roomName, { society: undefined }] as [string, SP]] : []),
    ...(sp.min || sp.max ? [[`${priceCur} ${sp.min && sp.max ? `${sp.min} to ${sp.max}` : sp.min ? `from ${sp.min}` : `up to ${sp.max}`}`, { min: undefined, max: undefined }] as [string, SP]] : []),
    ...(sp.cur ? [[`in ${sp.cur}`, { cur: undefined, min: undefined, max: undefined }] as [string, SP]] : []),
    ...(sp.due ? [[`due by ${dueSaid ?? sp.due}`, { due: undefined }] as [string, SP]] : []),
    ...(sp.score ? [[`Poster scores ${sp.score}+`, { score: undefined }] as [string, SP]] : []),
    ...(sp.ontime ? [["Posters who pay on time", { ontime: undefined }] as [string, SP]] : []),
    ...(sp.newp ? [["New posters only", { newp: undefined }] as [string, SP]] : []),
  ];
  const sortName = SORTS.find(([v]) => v === sort)?.[1] ?? "Newest";

  return (
    <section className="relative grid gap-3 min-w-0" aria-label="Filters">
      <MenuRow className={stack ? STACK : "flex gap-2 flex-wrap items-center min-w-0"}>
        <span className={cx(PILL, on.length ? "bg-brand text-[#1b1420]" : "bg-sunk text-ink-2")}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M4 5h16l-6 7.5V19l-4 1.5v-8z" /></svg>
          Filters{on.length > 0 && <span className="font-mono">({on.length})</span>}
        </span>
        {on.map(([label, extra]) => (
          <Link key={label} href={off(extra)} scroll={false} className={cx(PILL, "bg-brand text-[#1b1420] max-w-full")}>
            <span className="truncate">{label}</span><span aria-hidden className="opacity-70 text-[15px] leading-none">×</span><span className="sr-only">(take off)</span>
          </Link>
        ))}
        <Form action="/market" scroll={false} role="search" className={cx(PILL, "border border-line !px-1.5 !gap-1 min-w-0 max-w-full", searchClass)}>{/* keyed so a removed filter empties its box (QA row 10) */}
          <Keep sp={sp} except={["q"]} />
          <Input key={`q:${sp.q ?? ""}`} name="q" type="search" defaultValue={sp.q ?? ""} placeholder="Search jobs" maxLength={120} aria-label="Search the market" className="!h-8 !border-0 !bg-transparent !px-2 w-[132px] min-w-0 text-[13px]" />
          <button type="submit" className="shrink-0 rounded-full bg-sunk hover:bg-[color:var(--tint-brand)] px-3 h-[30px] text-[12.5px] font-semibold">Search</button>
        </Form>
        <Menu label={picked.length ? `Fields · ${picked.length}` : "Field"}>
          <span className="px-2.5 pt-1 pb-1.5 text-[12px] text-ink-3">Pick one or more; a job in any of them shows.</span>
          <Item href={off({ field: undefined })} on={!picked.length}>All fields</Item>
          {/* the one fields-of-work list, by bracket; Capital and Introductions are not types of work (item 77.2) */}
          {fields.filter((f) => picked.includes(f.id) || (!f.retired_to && (!fieldCounts || (fieldCounts.get(f.id) ?? 0) > 0))).map((f, i, all) => (
            <Fragment key={f.id}>
              {f.bracket_id && brackets[f.bracket_id] && all[i - 1]?.bracket_id !== f.bracket_id && <span className="px-2.5 pt-2 pb-0.5 text-[11.5px] font-semibold text-ink-3">{brackets[f.bracket_id]}</span>}
              <Item href={off({ field: toggled(f.id) })} on={picked.includes(f.id)} tick hue={f.hue_solid} count={fieldCounts?.get(f.id)}>{f.name}</Item>
            </Fragment>
          ))}
        </Menu>
        {industries.length > 0 && (
          <Menu label={industryName ? `Industry · ${industryName}` : "Industry"}>
            <span className="px-2.5 pt-1 pb-1.5 text-[12px] text-ink-3">Jobs posted by businesses in this industry.</span>
            <Item href={off({ industry: undefined })} on={!sp.industry}>Every industry</Item>
            {industries.map((b) => (
              <Fragment key={b.id}>
                <Item href={off({ industry: b.id })} on={sp.industry === b.id}>{b.name}</Item>
                {(sp.industry === b.id || sp.industry?.startsWith(`${b.id}.`)) && b.subs.map((x) => <Item key={x.id} href={off({ industry: x.id })} on={sp.industry === x.id}><span className="pl-3">{x.name}</span></Item>)}
              </Fragment>
            ))}
          </Menu>
        )}
        {(!sp.state || sp.state === "open") && (
          <Menu label="State">
            {STATES.map((s) => (
              <Link key={s} href={off({ state: s === "open" ? undefined : s })} scroll={false} aria-current={(sp.state ?? "open") === s ? "true" : undefined} className={cx("flex items-center min-h-[36px] px-2 rounded-[10px]", (sp.state ?? "open") === s ? "bg-[color:var(--tint-brand)]" : "hover:bg-[color:var(--tint-brand)]")}><StateMark state={s} /></Link>
            ))}
          </Menu>
        )}
        {!more && (
          <Menu label="Poster and terms">
            <p className="px-2.5 py-2 text-[12.5px] leading-[1.5] text-ink-2">The poster&apos;s score, how it pays, your rooms, posters who pay on time and new posters only come with Operator; Premium has the plans.</p>
          </Menu>
        )}
        {more && (
          <Menu label="Poster">
            <span className="px-2.5 pt-1 pb-1.5 text-[12px] text-ink-3">Score at least</span>
            <Item href={off({ score: undefined })} on={!sp.score}>Any score</Item>
            {SCORES.map((v) => <Item key={v} href={off({ score: v })} on={sp.score === v}>{v} or more</Item>)}
            <Item href={off({ ontime: sp.ontime ? undefined : "1" })} on={!!sp.ontime} tick>Pays on time</Item>
            <Item href={off({ newp: sp.newp ? undefined : "1" })} on={!!sp.newp} tick>New posters only (joined in the last 30 days)</Item>
          </Menu>
        )}
        {more && !sp.pay && (
          <Menu label="Paid in">
            {PAYS.filter(([v]) => v !== "usdc" || cryptoOn()).map(([v, l]) => <Item key={v} href={off({ pay: v || undefined })} on={(sp.pay ?? "") === v}>{l}</Item>)}
          </Menu>
        )}
        {!shape && (
          <Menu label="Shape">
            {SHAPES.map(([v, l]) => <Item key={v} href={off({ shape: v || undefined })} on={(sp.shape ?? "") === v}>{l}</Item>)}
          </Menu>
        )}
        {more && member && rooms.length > 0 && !roomName && (
          <Menu label="Your rooms">
            <Item href={off({ society: undefined })} on={!societyId}>Whole market</Item>
            {rooms.map((r) => <Item key={r.id} href={off({ society: r.id })} on={societyId === r.id}>{r.name}</Item>)}
          </Menu>
        )}
        <Menu label="More" wide right>
          {/* amounts in different currencies never compare: a price range is read in one, and a price order ranks each currency on its own */}
          <div className="grid gap-3 p-2">
            <div role="group" aria-label="Currency" className="grid gap-1.5">
              <span className="text-[12px] font-semibold text-ink-3">Currency</span>
              <div className="flex gap-1.5 flex-wrap">
                {[undefined, ...currenciesOn()].map((c) => <Link key={c ?? "any"} href={off({ cur: c })} scroll={false} aria-current={sp.cur === c ? "true" : undefined} className={cx("inline-flex items-center min-h-8 px-3 rounded-full text-[12.5px] font-semibold", sp.cur === c ? "bg-brand text-[#1b1420]" : "bg-sunk hover:bg-[color:var(--tint-brand)]")}>{c ?? "Any"}</Link>)}
              </div>
            </div>
            <Form action="/market" scroll={false} className="grid gap-1.5" aria-label="Price range">
              <Keep sp={sp} except={["min", "max", "cur"]} />
              <input type="hidden" name="cur" value={priceCur} />
              <span className="text-[12px] font-semibold text-ink-3">Price, {priceCur}</span>
              <div className="flex gap-1.5 items-center">
                <Input key={`min:${sp.min ?? ""}`} name="min" defaultValue={sp.min ?? ""} placeholder="from" inputMode="decimal" aria-label="Lowest price" className="!h-9 min-w-0 flex-1" />
                <Input key={`max:${sp.max ?? ""}`} name="max" defaultValue={sp.max ?? ""} placeholder="up to" inputMode="decimal" aria-label="Highest price" className="!h-9 min-w-0 flex-1" />
                <button type="submit" className="shrink-0 rounded-full bg-sunk hover:bg-[color:var(--tint-brand)] px-3 h-9 text-[12.5px] font-semibold">Set</button>
              </div>
            </Form>
            <div role="group" aria-label="Due within" className="grid gap-1.5">
              <span className="text-[12px] font-semibold text-ink-3">Due within</span>
              <div className="flex gap-1.5 flex-wrap">
                {WITHIN.map((d) => { const v = isoIn(d); return <Link key={d} href={off({ due: v })} scroll={false} aria-current={sp.due === v ? "true" : undefined} className={cx("inline-flex items-center min-h-8 px-3 rounded-full text-[12.5px] font-semibold", sp.due === v ? "bg-brand text-[#1b1420]" : "bg-sunk hover:bg-[color:var(--tint-brand)]")}>{d} days</Link>; })}
                <Link href={off({ due: undefined })} scroll={false} aria-current={!sp.due ? "true" : undefined} className={cx("inline-flex items-center min-h-8 px-3 rounded-full text-[12.5px] font-semibold", !sp.due ? "bg-brand text-[#1b1420]" : "bg-sunk hover:bg-[color:var(--tint-brand)]")}>Any time</Link>
              </div>
            </div>
            {sort.startsWith("price") && !sp.cur && <p className="text-[12px] text-ink-3">By price within each currency, {priceCur} first; pick a currency to rank one alone.</p>}
          </div>
        </Menu>
        <span className="ml-auto inline-flex items-center gap-2.5">
          <span className="font-mono text-[13px] text-ink-3">{total} {total === 1 ? "job" : "jobs"}</span>
          <Menu label={sortName} right quiet>
            {SORTS.map(([v, l]) => <Item key={v} href={off({ sort: v === "newest" ? undefined : v })} on={sort === v}>{l}</Item>)}
          </Menu>
          {right}
        </span>
      </MenuRow>
      {on.length > 0 && <Link href="/market" scroll={false} className="justify-self-start underline text-[12.5px] font-semibold text-ink-2 px-1">Clear every filter</Link>}
    </section>
  );
}
