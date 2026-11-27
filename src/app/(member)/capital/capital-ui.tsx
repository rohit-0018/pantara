// The Capital tab's left column and its locked panel, drawn as the Market draws its own (client call 2026-11-26, 8:17: "The capital tab:
// it's similar to the market but with capital bricks. The downside is it's a bit different: KYC, third-party services."): the search, the
// readings as big rows that filter the cards in place, the order, then the tab's facts. Verifying for Capital through a third-party check
// is not built: its button says so in place.
import Form from "next/form";
import Link from "next/link";
import { cx } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { LensIcon, type LensName } from "@/modules/jobs/ui/market/LensIcon";
import { SoonButton } from "./SoonButton";

export type CapitalReading = { id: LensName; name: string; n: number; sub: string; href: string; tone: string; on: boolean };
export const SORTS = [["rated", "Most recommended"], ["newest", "Newest"], ["price_desc", "Largest"], ["deadline", "Closing first"]] as const;
export type CapitalSort = (typeof SORTS)[number][0];

export function CapitalSearch({ q }: { q?: string }) {
  return (
    <Form action="/capital" scroll={false} role="search" className="flex items-center h-12 rounded-full pl-4 pr-1.5 gap-2" style={{ background: "#fff", color: "#1b1420", boxShadow: "inset 0 0 0 1px var(--color-line)" }}>
      <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 opacity-50"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input key={`q:${q ?? ""}`} name="q" type="search" defaultValue={q ?? ""} maxLength={120} aria-label="Search the raises" placeholder="Search raises" className="mk-doorsearch flex-1 min-w-0 h-full bg-transparent text-[15px] placeholder:text-[color-mix(in_srgb,currentColor_45%,transparent)]" />
      <button type="submit" className="shrink-0 h-9 px-4 rounded-full text-[13.5px] font-semibold cursor-pointer" style={{ background: "#1b1420", color: "#fff" }}>Search</button>
    </Form>
  );
}

/** The column: the name, the search, the readings, the order, the way to raise, and the facts. */
export function CapitalNav({ readings, sort, sortHref, search, raise, facts }: { readings: CapitalReading[] | null; sort: CapitalSort; sortHref: (s: CapitalSort) => string; search: React.ReactNode | null; /** where a raiser starts, when they may post */ raise: boolean; facts: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-w-0">
      <div className="grid gap-1 px-1">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Capital</h1>
        <p className="text-[13.5px] text-ink-2">Raises, read by checked investors</p>
      </div>
      {search}
      {readings && (
        <ul className="relative flex lg:grid gap-1.5 lg:gap-1 overflow-x-auto lg:overflow-visible -mx-1 px-1 pb-1 lg:pb-0 [scrollbar-width:none]" aria-label="Quick readings of the raises">
          {readings.map((r) => (
            <li key={r.id} className="shrink-0 lg:shrink">
              <Link href={r.href} scroll={false} aria-current={r.on ? "true" : undefined} className="block">
                <span title={r.sub} className={cx("mk-reading flex items-center gap-3 h-11 lg:h-12 pl-3.5 pr-4 rounded-full text-[14px] lg:text-[15px] font-semibold whitespace-nowrap transition-colors",
                  r.on ? "bg-brand text-[#1b1420]" : "bg-sunk lg:bg-transparent text-ink hover:bg-[color:var(--tint-brand)]")}>
                  <span style={{ color: r.on ? "#1b1420" : r.tone }}><LensIcon name={r.id} size={20} /></span>
                  <span className="flex-1">{r.name}</span>
                  <span className={cx("text-[13px] tabular-nums", !r.on && "text-ink-3")}>{r.n}</span>
                  <span className="sr-only">({r.sub})</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {readings && (
        <nav aria-label="Order" className="grid gap-2">
          <span className="px-1 text-[13px] font-semibold text-ink-2">Order</span>
          <span className="flex flex-wrap gap-1.5">
            {SORTS.map(([k, name]) => (
              <Link key={k} href={sortHref(k)} scroll={false} aria-current={sort === k ? "true" : undefined}
                className={cx("inline-flex items-center h-9 px-3.5 rounded-full text-[13px] font-semibold", sort === k ? "bg-ink text-paper" : "border border-line text-ink-2 hover:text-ink hover:bg-[color:var(--tint-brand)]")}>{name}</Link>
            ))}
          </span>
        </nav>
      )}
      {raise && <div className="grid gap-2"><ButtonLink href="/studio?new=1" tone="line" size="lg" className="w-full">Raise money in the Studio</ButtonLink></div>}
      {facts}
    </div>
  );
}

/** What the tab is, in three short lines: the open raises, the fee, and House's free raises. */
export function CapitalFacts({ open, fee, free }: { open: number; fee: string; free: number }) {
  return (
    <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] text-[13.5px]">
      {[[`${open}`, open === 1 ? "open raise" : "open raises"], [fee, "flat per raise, paid at posting"], [`${free}`, "raises free on House"]].map(([fig, what]) => (
        <li key={what} className="bg-surface flex items-baseline gap-2 px-4 py-3"><b className="font-display font-[800] text-[18px] tracking-[-0.02em] tabular-nums">{fig}</b><span className="text-ink-2">{what}</span></li>
      ))}
    </ul>
  );
}

/** For a company that cannot read raises yet: the steps in, each with where it starts. Verifying for Capital (identity and investor status
 *  through a verification partner) is not built, so its button says Coming soon; the check a person at Pantara reviews works today. */
export function CapitalLocked() {
  const steps = [
    { title: "Verify for Capital", says: "Your identity and investor status, checked by a verification partner.", act: <SoonButton label="Verify for Capital" /> },
    { title: "Or the investor check", says: "Reviewed by a person at Pantara, free. In the UK a signed high net worth or sophisticated investor statement, renewed every 12 months; in the US, accredited status.", act: <ButtonLink href="/settings#verification" tone="line">Start the investor check</ButtonLink> },
    { title: "An investor plan", says: "Investor reads raises up to 50,000; Investor Pro reads every raise.", act: <ButtonLink href="/premium" tone="line">See the plans</ButtonLink> },
  ];
  return (
    <section aria-labelledby="locked-h" className="rounded-[22px] bg-surface border border-line p-5 md:p-7 grid gap-5 min-w-0">
      <div className="flex items-start gap-4">
        <span aria-hidden className="grid place-items-center size-12 shrink-0 rounded-[14px] bg-sunk text-ink-2">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
        </span>
        <div className="grid gap-1.5 min-w-0">
          <h2 id="locked-h" className="font-display font-[800] text-[22px] md:text-[26px] leading-[1.05] tracking-[-0.03em]">Capital opens once you are verified</h2>
          <p className="text-[14px] text-ink-2 max-w-[60ch]">Only checked investors read raises, and only an accepted raiser posts one.</p>
        </div>
      </div>
      <ol className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-surface grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center px-4 md:px-5 py-4">
            <span aria-hidden className="grid place-items-center size-7 rounded-[8px] bg-sunk text-[13px] font-bold text-ink-2">{i + 1}</span>
            <span className="grid gap-0.5 min-w-0"><b className="text-[15px] font-semibold">{s.title}</b><span className="text-[13px] text-ink-2 leading-[1.45]">{s.says}</span></span>
            <span className="sm:justify-self-end">{s.act}</span>
          </li>
        ))}
      </ol>
      <p className="text-[12.5px] text-ink-3">Raisers need a verified company, the founder&apos;s identity, and the papers investors read: financials, cap table, pitch. <Link href="/help" className="underline font-semibold text-ink-2">How checks work</Link></p>
    </section>
  );
}
