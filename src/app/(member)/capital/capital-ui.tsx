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
import { Reveal, CountFigure } from "@/ui/motion";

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
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Capital markets</h1>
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
          <span className="px-1 text-[12px] text-ink-3">No raise pays for its place</span>
        </nav>
      )}
      {raise && <div className="grid gap-2"><ButtonLink href="/studio?new=1" tone="line" size="lg" className="w-full">Raise money in the Studio</ButtonLink></div>}
      {facts}
    </div>
  );
}

/** What the tab is, in three figures: the open raises, the fee, and House's free raises. In the column each figure stands over its words, so
 *  a fee such as £1,000 never breaks across lines (2026-11-28); `strip`: the three side by side, as the head of the locked tab. */
export function CapitalFacts({ open, fee, free, strip = false }: { open: number; fee: string; free: number; strip?: boolean }) {
  const facts = [[`${open}`, open === 1 ? "open raise" : "open raises"], [fee, "flat per raise, paid at posting"], [`${free}`, "raises free on House"]] as const;
  return (
    <ul className={`grid ${strip ? "grid-cols-3" : ""} gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]`}>
      {facts.map(([fig, what]) => (
        <li key={what} className={`bg-surface grid gap-1 min-w-0 ${strip ? "px-4 md:px-5 py-4" : "px-4 py-3"}`}><b className={`font-display font-[800] ${strip ? "text-[26px]" : "text-[20px]"} leading-none tracking-[-0.03em] tabular-nums whitespace-nowrap`}><CountFigure text={fig} /></b><span className="text-[13px] leading-[1.35] text-ink-2">{what}</span></li>
      ))}
    </ul>
  );
}

/** The last 30 days on Capital (Capital Tab: the monthly report, here too), over the raises this plan reads: a small card in the column. */
export function CapitalMonthCard({ m }: { m: { opened: number; closed: number; ratings: number; recommend: number; top: { code: string; title: string } | null } }) {
  const rows = [["New raises", m.opened], ["Closed", m.closed], ["Ratings", m.ratings], ["Recommended", m.recommend]] as const;
  return (
    <section aria-labelledby="cap-month" className="rounded-[18px] bg-surface px-4 py-3.5 grid gap-2.5 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0">
      <h2 id="cap-month" className="text-[13px] font-semibold text-ink-2">Last 30 days</h2>
      <dl className="grid gap-1.5 text-[13.5px]">
        {rows.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-3"><dt className="text-ink-2">{k}</dt><dd className="font-semibold tabular-nums text-ink">{v}</dd></div>)}
      </dl>
      {m.top && <Link href={`/jobs/${m.top.code}`} className="text-[12.5px] font-semibold text-ink underline underline-offset-2 truncate">Most recommended: {m.top.title}</Link>}
    </section>
  );
}

/** The locked tab's head, as Societies draws its own: the name, one line, and the facts as one strip. */
export function CapitalHead({ facts }: { facts: React.ReactNode }) {
  return (
    <header className="grid gap-5">
      <div className="grid gap-1.5 min-w-0">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Capital markets</h1>
      </div>
      {facts}
    </header>
  );
}

const LOCK = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
const svg = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MARK = {
  partner: <svg {...svg}><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z" /><path d="m9 12 2.2 2.2L15.5 10" /></svg>,
  person: <svg {...svg}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></svg>,
  plan: <svg {...svg}><path d="M3 8.5 7 12l5-7 5 7 4-3.5L19.5 18h-15z" /><path d="M4.5 21h15" /></svg>,
};

/** What each check asks, step by step, and what opens once it passes (modules/verification/capital.ts). */
const GUIDE = [
  { who: "If you invest", steps: [
    "Your identity, checked once.",
    "A proof for where you are: in the US, accredited status; in the UK, a high net worth or sophisticated investor statement; in the EU, your country's rules.",
    "A person at Pantara reviews it. It costs nothing.",
    "Pick Investor (raises up to 50,000) or Investor Pro (every raise).",
  ], then: "read the raises, rate them, keep your pipeline and get told about new ones. A UK statement is renewed every 12 months." },
  { who: "If you raise", steps: [
    "Your company, verified.",
    "The founder's identity, checked.",
    "The papers investors read: financials, cap table and the pitch.",
    "Based where Pantara can list a raise.",
  ], then: "post your raise from the Studio. Each raise has a flat fee, and House includes your first two." },
] as const;

/** One way in: its mark, what it is, what it takes, and where it starts, the button at the card's foot. */
function Way({ mark, title, says, act, or = false, i = 0 }: { mark: React.ReactNode; title: string; says: string; act: React.ReactNode; /** the next card is the other way: a small "or" between the two */ or?: boolean; /** its place, for the order it steps in */ i?: number }) {
  return (
    <div className="rv-rise relative rounded-[18px] border border-line bg-surface p-4 md:p-5 grid gap-4 content-between min-w-0 h-full" style={{ "--i": i * 2 + 2 } as React.CSSProperties}>
      {or && <span aria-hidden style={{ "--i": 9 } as React.CSSProperties} className="pop hidden lg:grid absolute z-10 top-1/2 -right-[28px] -translate-y-1/2 place-items-center size-8 rounded-full bg-surface border border-line text-[12px] font-semibold text-ink-2">or</span>}
      <div className="grid gap-2">
        <span aria-hidden className="grid place-items-center size-10 rounded-[12px] bg-sunk text-ink">{mark}</span>
        <b className="text-[15px] font-semibold leading-snug">{title}</b>
        <span className="text-[13px] leading-[1.45] text-ink-2">{says}</span>
      </div>
      <div>{act}</div>
    </div>
  );
}

/** For a company that cannot read raises yet, the way in as the two steps it is (2026-11-28; before, three numbered rows read as three steps
 *  when two were either-or): first get checked, by the verification partner or by the investor check a person at Pantara reviews, then take
 *  an investor plan. Verifying through the partner is not built, so its button says Coming soon; the investor check works today. */
export function CapitalLocked() {
  return (
    // it plays once as it comes into view: the lock pops, the three ways step in one after another, the or pops between the first two
    <section aria-labelledby="locked-h" className="rounded-[22px] bg-surface border border-line p-5 md:p-7 min-w-0"><Reveal className="grid gap-6 min-w-0">
      <div className="flex items-start gap-4">
        <span aria-hidden className="pop grid place-items-center size-12 shrink-0 rounded-[14px] bg-sunk text-ink-2">{LOCK}</span>
        <div className="grid gap-1.5 min-w-0">
          <h2 id="locked-h" className="font-display font-[800] text-[22px] md:text-[26px] leading-[1.05] tracking-[-0.03em]">Capital opens once you are verified</h2>
        </div>
      </div>
      {/* the three ways as one row of equal cards (user 2026-11-28: "all 3 boxes the same size"), the two steps named over them */}
      <div className="grid gap-x-6 gap-y-2.5 lg:grid-cols-3 items-stretch">
        <Way or mark={MARK.partner} title="Verify for Capital" says="Your identity and investor status, checked by a verification partner." act={<SoonButton label="Verify for Capital" />} />
        <span aria-hidden className="lg:hidden justify-self-center text-[12.5px] font-semibold text-ink-3">or</span>
        <Way i={1} mark={MARK.person} title="The investor check" says="Reviewed by a person at Pantara, free. In the UK a signed high net worth or sophisticated investor statement, renewed every 12 months; in the US, accredited status."
          act={<ButtonLink href="/settings#verification" tone="line">Start the investor check</ButtonLink>} />
        <Way i={2} mark={MARK.plan} title="Investor or Investor Pro" says="Investor reads raises up to 50,000; Investor Pro reads every raise." act={<ButtonLink href="/premium" tone="line">See the plans</ButtonLink>} />
      </div>
      {/* what each check asks and what opens after it (the user, 2026-12-03: "explain more details here"), read from the rules in
          modules/verification/capital.ts; no time is promised, as none is set */}
      <div className="grid gap-3 md:grid-cols-2">
        {GUIDE.map((g, k) => (
          <div key={g.who} className="rv-rise grid gap-3 content-start rounded-[18px] bg-sunk p-4 md:p-5 min-w-0" style={{ "--i": 8 + k } as React.CSSProperties}>
            <b className="text-[15px] font-semibold">{g.who}</b>
            <ol className="grid gap-2.5">
              {g.steps.map((s, n) => (
                <li key={s} className="flex items-start gap-2.5 text-[13.5px] leading-[1.45]">
                  <span aria-hidden className="grid place-items-center size-6 shrink-0 rounded-[8px] bg-surface text-[12px] font-bold tabular-nums">{n + 1}</span>
                  <span className="min-w-0">{s}</span>
                </li>
              ))}
            </ol>
            <p className="text-[13px] leading-[1.45] text-ink-2"><span className="font-semibold text-ink">Then: </span>{g.then}</p>
          </div>
        ))}
      </div>
      <p className="text-[12.5px] text-ink-3"><Link href="/help" className="underline font-semibold text-ink-2">How checks work</Link></p>
    </Reveal></section>
  );
}
