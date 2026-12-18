// The frame: a rail with the navigation's places and the All door, or a thin bar when signed out (design/11 §Navigation; the places
// themselves, and what lives inside them, are ui/nav-places).
import Link from "next/link";
import { Mark } from "./Mark";
import type { Actor } from "@/core/session";
import { Icon } from "./icons";
import { PlanBadge } from "./PlanBadge";
import { stateWord } from "./labels";
import { LastSaid } from "./LastSaid";
import { signOutAction } from "@/app/_actions/auth";
import { switchCompanyAction, dismissMovedAction } from "@/app/_actions/settings";
import { ActForm } from "./ActForm";
import { FormCompanyProvider } from "./FormCompany";
import { newsOf } from "./said";
import { CreditsRing } from "./CreditsRing";
import { NotificationsPeek } from "@/modules/notifications/ui/NotificationsPeek";
import { RailNav, PlaceCrumb, Lock } from "./RailNav";
import { lockOf } from "@/modules/search/unlock";
import { BackForward } from "./BackForward";
import { GUIDE } from "@/modules/assistant/guide";
import { PLACE_HUE, PLACE_INK } from "@/modules/assistant/places";
import { NAV, BAR, SOON, MARKET_INNER, NO_PINS, railPlaces, type NavPlace, type Pins } from "./nav-places";
import { QuickFind, OpenAll } from "@/modules/search/ui/QuickFind";
import { PaidPlanProvider } from "./PaidPlan";
import { AssistantDock } from "@/modules/assistant/ui/Dock";
import { allowed } from "@/core/authz";
import { DevicePlaceSync } from "@/modules/accounts/ui/settings/DevicePlace";
import { ThemeSwitch } from "./ThemeSwitch";
import { AskPantara } from "./AskPantara";
import { RailFrame, RailHide, RailShow, RailMark } from "./RailFrame";

// every place by its path, for the crumb in the top bar (the guide is the one list of places)
const PLACE_NAMES: Record<string, string> = Object.fromEntries([...GUIDE].sort((a, b) => Number(b.path.includes(":")) - Number(a.path.includes(":"))).map((g) => [g.path.split("/:")[0] || "/", g.name])); // "/jobs/:code" answers for "/jobs/…"; a plain page wins over its pattern

export const DOORS = [{ label: "Help", href: "/help" }, { label: "Terms", href: "/promises" }] as const;
/** Without a company the member places lead nowhere (they redirect to Settings): the rail shows only what works, the Market with the
 *  companies inside it. */
const NO_COMPANY_INNER = MARKET_INNER.filter((x) => x.href === "/directory");

/** a piece's place in the rail's fold-away sequence (globals.css · "The rail folds away") */
const at = (i: number) => ({ "--i": i }) as React.CSSProperties;

type Mine = { id: string; name: string; kind: string; role: string; /** unread notices and messages, for a company not acted as (27 P-7) */ unread?: number; messages?: number };
/** A company of the viewer's that an operator restricted, suspended or removed, with the reason they wrote. */
export type Standing = { name: string; state: string; reason: string };

export function Shell({ actor, night = true, railHidden = false, pins = NO_PINS, unread, termsDue = false, badges = {}, companies = [], standing = null, credits = null, locked = {}, children }: { actor: Actor | null; /** the viewer's theme, for the switch in the bar (ui/theme) */ night?: boolean; /** the viewer folded the rail away (ui/rail) */ railHidden?: boolean; /** the places the viewer pinned to the rail or took off it (ui/rail) */ pins?: Pins; unread: number; termsDue?: boolean; badges?: Record<string, number>; /** places a new company has not opened yet, each with how it opens (modules/search/unlock) */ locked?: Record<string, string>; companies?: Mine[]; standing?: Standing | null; /** credits left this month of the plan's grant, for the ring above You */ credits?: { left: number; monthly: number; plan: string; used: number; kinds: { kind: string; n: number; times: number }[]; top: boolean; turn: number; cut: number; work?: number; paid: boolean; house?: boolean; code?: string; perk: { name: string; monthly: number } | null } | null; children: React.ReactNode }) {
  if (!actor) {
    return (
      <div className="min-h-full">
        <header className="flex items-center justify-between px-5 h-14 mx-auto w-full max-w-[1440px]">
          <Link href="/welcome" className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.02em] text-ink"><Mark size={26} />Pantara</Link>
          <nav className="flex items-center gap-3 sm:gap-4 text-[13px] whitespace-nowrap">
            <Link href="/market" className="inline-flex items-center min-h-6 py-1 text-ink-2 hover:text-ink">Market</Link>
            <Link href="/directory" className="hidden sm:inline-flex items-center min-h-6 py-1 text-ink-2 hover:text-ink">Companies</Link>
            <Link href="/premium" className="hidden sm:inline-flex items-center min-h-6 py-1 text-ink-2 hover:text-ink">Plans</Link>
            <Link href="/enter" className="inline-flex items-center min-h-6 py-1 text-ink-2 hover:text-ink">Sign in</Link>
            <ThemeSwitch night={night} />
            <Link href="/join" className="inline-flex items-center h-10 rounded-full bg-ink text-paper px-5 font-semibold">Join</Link>
          </nav>
        </header>
        <main id="main" tabIndex={-1} className="px-4 md:px-6 pb-16 outline-none mx-auto w-full max-w-[1440px]">{/* one width on a big screen, as a member's pages have: every band of the front door lines up with the hero */}<LastSaid />{children}</main>
      </div>
    );
  }
  // Without a company the member places lead nowhere (they redirect to Settings), so the rail shows only what works:
  // Home (the operator overview for an operator), the Market with the Companies inside it, and the doors. The sentence in the bar says why.
  const inCompany = !!actor.companyId;
  const places: readonly NavPlace[] = inCompany ? railPlaces(pins) : [{ label: "Home", href: actor.operator ? "/ops" : "/settings", icon: "home" }, { label: "Market", href: "/market", icon: "market", inner: NO_COMPANY_INNER }];
  const more = [...(actor.operator ? [{ label: "Operator", href: "/ops" }] : []), { label: "Companies", href: "/directory" }, { label: "Societies", href: "/societies" }];
  // the phone's bar: five of the places (ui/nav-places BAR); its sheet holds the others, what is inside the Market, what is coming, and
  // the account's own doors
  const bar = inCompany ? NAV.filter((p) => BAR.includes(p.href)) : places;
  const soon = { group: "Coming soon", hue: "var(--color-ink-3)", ink: "var(--color-ink-2)", items: SOON.map((s) => ({ href: s.path, name: s.label, badge: 0, why: "Coming soon", soon: true })) };
  const sheet = [
    { group: "Places", hue: PLACE_HUE[0]!, ink: PLACE_INK[0]!, items: NAV.filter((p) => !BAR.includes(p.href)).map((p) => ({ href: p.href, name: p.label, badge: badges[p.href] ?? 0, why: lockOf(locked, p.href), soon: false })) },
    { group: "Inside the Market", hue: PLACE_HUE[1]!, ink: PLACE_INK[1]!, items: MARKET_INNER.map((x) => ({ href: x.href, name: x.label, badge: 0, why: lockOf(locked, x.href), soon: false })) },
    soon,
    { group: "Your account", hue: "var(--color-ink-3)", ink: "var(--color-ink-2)", items: [
      { href: "/search", name: "Search", badge: 0, why: null, soon: false }, { href: "/notifications", name: "Notifications", badge: unread, why: null, soon: false }, { href: "/settings", name: "You · settings", badge: 0, why: null, soon: false },
      ...(actor.operator ? [{ href: "/ops", name: "Operator", badge: 0, why: null, soon: false }] : []), ...DOORS.map((d) => ({ href: d.href, name: d.label, badge: 0, why: null, soon: false })),
    ] },
  ];
  return (
    <FormCompanyProvider companyId={actor.companyId}><PaidPlanProvider house={!!credits?.house}>{/* every form below carries the company it was drawn for (27 P-1, P-2) */}
    <RailFrame hidden={railHidden}>
      {/* the rail is fixed to the viewport and scrolls on its own when the window is short, so the bottom doors never fall off; hidden, it
          slides out and leaves the page the whole width (ui/RailFrame) */}
      <aside id="side-rail" aria-label="Places and account" className="hidden md:flex flex-col items-center py-2 gap-0.5 bg-paper border-r border-line fixed inset-y-0 left-0 w-[72px] overflow-y-auto rail-side">
        {/* each piece carries its place in the sequence (--i) for when the rail folds away and comes back (ui/RailFrame) */}
        <div className="rail-item mb-2" style={at(0)}><RailMark><Mark size={36} /></RailMark></div>
        <RailNav places={places} badges={badges} locked={locked} from={2} />
        {/* every place and what is inside each, over the page (⌘K); said in the title, not in a line of type above the icon */}
        <div className="rail-item mt-1" style={at(places.length + 2)}><OpenAll title="Everywhere you can get to  ⌘K" className="flex flex-col items-center gap-0.5 w-14 py-[7px] rounded-[14px] hover:bg-[color:var(--tint-brand)] text-ink-3 hover:text-ink">
          <Icon name="all" /><span className="text-[10px] font-semibold">All</span>
        </OpenAll></div>
        <div className="mt-auto flex flex-col items-center gap-1">
          <div className="rail-item" style={at(places.length + 3)}><NotificationsPeek unread={unread} /></div>
          {credits && <div className="rail-item" style={at(places.length + 4)}><CreditsRing {...credits} name={actor?.personName ?? null} email={actor?.email ?? ""} /></div>}
          <div className="rail-item" style={at(places.length + 5)}><Link href="/settings" className="flex flex-col items-center w-14 py-2 rounded-[14px] hover:bg-[color:var(--tint-brand)] text-ink-3 hover:text-ink"><Icon name="you" /><span className="text-[10px]">You</span></Link></div>
          <form action={signOutAction} className="rail-item" style={at(places.length + 6)}><button type="submit" className="flex flex-col items-center w-14 py-2 rounded-[14px] hover:bg-[color:var(--tint-brand)] text-ink-3 hover:text-ink"><Icon name="out" /><span className="text-[10px]">Log out</span></button></form>
        </div>
      </aside>
      <RailHide />
      <RailShow />
      <div className="min-w-0">
        {/* one bar, as the prototype draws it: where you are (its name alone, no mark before it: user 2026-11-27), who you act as, and
            the two doors to help. Every place is on the rail and on its All tile (⌘K); the old row of fifteen links is gone. */}
        {/* the bar stays at the top while the page scrolls, so Back is always in reach (client call 2026-11-07) */}
        <header className="rail-bar sticky top-0 z-30 bg-paper flex items-center justify-between gap-3 sm:flex-wrap px-4 md:px-6 pt-3 pb-2 text-[12.5px] text-ink-3 mx-auto w-full max-w-[1600px]">
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap text-[13px] text-ink-2"><BackForward /><PlaceCrumb names={PLACE_NAMES} operator={!!actor.operator} /><span aria-hidden className={actor.companyId || actor.operator ? "text-ink-3 max-sm:hidden" : "text-ink-3"}>·</span>
          {actor.companyId
            ? <span className="hidden sm:contents"><ActingAs actor={actor} companies={companies} /></span> // one row on a phone: who you act as and the plan give way (user 2026-11-26)
            : actor.operator ? <span className="font-semibold text-ink max-sm:hidden">Operator</span> // an operator runs the platform; they are not asked to join a company (on a phone the ops row under the bar says it)
            : standing ? <span><b className="text-ink font-semibold">{standing.name}</b> is {standing.state}</span> // not "make one": that read as a way round a suspension (G.md D3)
            : <span>not in a company: <Link href="/settings#companies" className="underline text-ink">make one or accept an invitation</Link></span>}
          {credits?.code && <Link href="/premium" aria-label={`Your plan: ${credits.plan}`} title={`${credits.plan} plan`} className="rounded-full max-sm:hidden"><PlanBadge code={credits.code} name={credits.plan} compact /></Link>}
          {!actor.verified && <Link href="/verify" className="rounded-full bg-brand-soft text-brand-ink px-3 py-1 font-semibold">Confirm your email to act</Link>}
          {termsDue && <Link href="/promises" className="rounded-full bg-brand-soft text-brand-ink px-3 py-1 font-semibold">The terms changed: read and accept to act</Link>}
          </div>
          {/* the notes on this screen open under the bar instead of taking a row on every page; the pill is the one door to the assistant */}
          <div className="flex items-center gap-2 shrink-0">{/* one chat on every page (Checklist 33): its door, for one who may act for a company; the free help stays in the Dock for anyone */}{inCompany && allowed(actor, "company.act", null).ok && <AskPantara />}{/* the light/night switch on every page, left of the page's notes (ui/ThemeSwitch) */}<ThemeSwitch night={night} /></div>{/* "What is this page?" and "Ask about this page" removed (owner 2026-11-28); Checklist 33 brought back one door, "Ask Pantara AI" */}
        </header>
        <main id="main" tabIndex={-1} className="outline-none px-4 md:px-6 pb-28 md:pb-24 mx-auto w-full max-w-[1600px]">{/* one width for every page: centred on a wide window, never a blank half */}{standing && <StandingNote s={standing} />}{actor.movedFrom && <MovedNote from={actor.movedFrom} now={actor.companyId ? actor.companyName : null} />}<LastSaid /><DevicePlaceSync />{children}
          {/* no foot on a member screen (user 2026-11-25): Help and Terms are in the places list and More (DOORS), Help on the credits ring */}
        </main>
        <QuickFind locked={locked} pins={inCompany ? pins : null} />
        {/* the assistant on every page, signed in: help is free to all; record questions follow the company's plan, credits and role */}
        <AssistantDock key={actor.companyId ?? "none"} /* another company acted as: its conversations are not this one's */ inCompany={inCompany} canAct={allowed(actor, "company.act", null)} place={PLACE_NAMES} />
        <nav aria-label="Places" className="md:hidden fixed bottom-0 inset-x-0 z-[25] h-14 bg-paper border-t border-line flex justify-around items-center">
          {/* a place not open yet stays on the bar, dimmed under a lock; it leads to the first steps on Home, which say how it opens */}
          {bar.map((p) => locked[p.href]
            ? (<Link key={p.href} href="/#getting-around" data-tour={p.href} aria-label={`${p.label}, not open yet. ${locked[p.href]}`} className="relative flex flex-col items-center text-ink-3 text-[10px] px-2"><span className="flex flex-col items-center"><span className="opacity-40 grid"><Icon name={p.icon} /></span>{p.label}</span><span aria-hidden className="absolute -top-0.5 right-1 grid place-items-center w-[15px] h-[15px] rounded-full bg-paper border border-line text-ink-2"><Lock /></span></Link>)
            : (<Link key={p.href} href={p.href} data-split data-tour={p.href} className="flex flex-col items-center text-ink-3 text-[10px] px-2"><Icon name={p.icon} />{p.label}</Link>))}
          {/* every other door, on a phone: a sheet with no script behind it (SPEC §Every screen · 1) */}
          <details data-menu className="group">
            {/* the backdrop sits inside the summary, so a tap anywhere outside the sheet closes it, still with no script; the tab reads Close while open */}
            <summary className="list-none cursor-pointer flex flex-col items-center text-ink-3 text-[10px] px-2 relative group-open:text-ink" aria-label="More places">
              <span aria-hidden className="hidden group-open:block fixed inset-0 bottom-14 bg-[#1d1320]/45" />
              <span className="relative flex flex-col items-center"><Icon name="more" /><span className="group-open:hidden">More</span><span className="hidden group-open:inline font-semibold">Close</span></span>
              {unread > 0 && <span className="absolute -top-1 right-0 min-w-4 h-4 px-1 rounded-full bg-brand text-[#1b1420] text-[10px] grid place-items-center group-open:hidden">{unread}</span>}
            </summary>
            <div className="fixed bottom-14 inset-x-0 rounded-t-[24px] bg-paper px-4 pt-3 pb-4 text-[14px] max-h-[75vh] overflow-y-auto">
              <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
              <div className="font-display font-[800] text-[18px] tracking-[-0.02em] mb-3">Everything else</div>
              {inCompany ? (
                // the prototype's drawer (legacy MobileNav): the five places not on the bar, what is inside the Market, what is coming, then the
                // account; a place is a link the router follows (the split plays over it, ui/SplitReveal, and the sheet shuts behind it)
                <div className="grid gap-4">
                  {sheet.map((g) => (
                    <div key={g.group} className="grid gap-1">
                      <div className="text-[12.5px] font-semibold text-ink-3 px-1">{g.group}</div>
                      {g.items.map((it) => it.soon ? (
                        // coming soon: shown, greyed, never a link
                        <div key={it.href} className="min-h-[46px] flex items-center gap-3 px-2 py-1.5 rounded-[14px] text-ink-3">
                          <span aria-hidden className="w-[30px] h-[30px] rounded-[9px] grid place-items-center text-[13px] font-[800] shrink-0 bg-sunk">{it.name.slice(0, 1)}</span>
                          <span className="grid leading-[1.25]"><span className="text-[15px] font-semibold">{it.name}</span><span className="text-[12px]">Coming soon</span></span>
                        </div>
                      ) : it.why ? (
                        // not open yet: said with how it opens, instead of a door that leads nowhere new
                        <div key={it.href} className="min-h-[46px] flex items-center gap-3 px-2 py-1.5 rounded-[14px] text-ink-3">
                          <span aria-hidden className="w-[30px] h-[30px] rounded-[9px] grid place-items-center shrink-0 bg-sunk text-ink-2"><Lock /></span>
                          <span className="grid leading-[1.25]"><span className="text-[15px] font-semibold">{it.name}</span><span className="text-[12px]">{it.why}</span></span>
                        </div>
                      ) : (
                        <Link key={it.href} href={it.href} data-split className="min-h-[46px] flex items-center gap-3 px-2 py-1.5 rounded-[14px] hover:bg-sunk text-[15px] font-semibold text-ink">
                          <span aria-hidden className="w-[30px] h-[30px] rounded-[9px] grid place-items-center text-[13px] font-[800] shrink-0" style={{ background: `color-mix(in srgb, ${g.hue} 16%, transparent)`, color: g.ink }}>{it.name.replace(/^The /, "").slice(0, 1)}</span>
                          {it.name}{it.badge ? <span className="ml-auto rounded-full bg-brand text-[#1b1420] px-1.5 text-[11px]">{it.badge}</span> : null}
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
              <div className="grid grid-cols-2 gap-2">
                <a href="/search" className="px-3 py-3 rounded-[12px] bg-sunk hover:bg-line text-ink">Search</a>
                <a href="/notifications" className="px-3 py-3 rounded-[12px] bg-sunk hover:bg-line text-ink">Notifications{unread > 0 && <span className="ml-2 rounded-full bg-brand text-[#1b1420] px-1.5 text-[11px]">{unread}</span>}</a>
                {more.map((m) => <a key={m.href} href={m.href} className="px-3 py-3 rounded-[12px] bg-sunk hover:bg-line text-ink">{m.label}</a>)}
                <a href="/settings" className="px-3 py-3 rounded-[12px] bg-sunk hover:bg-line text-ink">You · settings</a>
                {DOORS.map((m) => <a key={m.href} href={m.href} className="px-3 py-3 rounded-[12px] bg-sunk hover:bg-line text-ink">{m.label}</a>)}
              </div>
              )}
              <div className="mt-3 flex gap-2 flex-wrap">
                <form action={signOutAction}><button type="submit" className="rounded-full border border-line px-4 py-3">Log out</button></form>
              </div>
            </div>
          </details>
        </nav>
      </div>
    </RailFrame>
    </PaidPlanProvider></FormCompanyProvider>
  );
}

/** The first tab stop on every page: straight past the rail and the bar to the page itself (25 X-3). */
export function SkipLink() {
  return <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-ink focus:text-paper focus:px-4 focus:py-2.5 focus:text-[14px] focus:font-semibold">Skip to content</a>;
}

/** Who you act as, said plainly (an individual works as themselves, with no role), and, for a person in more than one company,
 *  a switch right there: it used to sit only in Settings, off-screen on a phone (walkthrough 2026-10-17). */
function ActingAs({ actor, companies }: { actor: Actor; companies: Mine[] }) {
  const me = companies.find((c) => c.id === actor.companyId);
  // on a phone the bar is one line, as the prototype's is: the lead-in and the role give way, a long name is cut short
  const name = <b className="text-ink font-semibold inline-block max-w-[32vw] sm:max-w-none truncate align-bottom">{actor.companyName}</b>;
  const who = me?.kind === "individual"
    ? <><span className="hidden sm:inline">You work as </span>{name}</>
    : <><span className="hidden sm:inline">You are in </span>{name}{actor.role && <span className="hidden sm:inline text-ink-3"> · {stateWord("role", actor.role)}</span>}</>;
  const others = companies.filter((c) => c.id !== actor.companyId);
  if (!others.length) return <span>{who}</span>;
  const news = others.reduce((n, c) => n + (c.unread ?? 0) + (c.messages ?? 0), 0); // seen without opening the menu (27 P-7)
  return (
    <details data-menu key={actor.companyId} className="relative group">{/* keyed: a switch remounts it closed instead of covering the sentence that says it worked */}
      <summary className="list-none cursor-pointer inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 hover:bg-sunk">{who}<span className="ml-1 rounded-full border border-line px-2 text-[11.5px] font-semibold text-ink-2">Switch company{news > 0 && <span className="ml-1 rounded-full bg-brand text-[#1b1420] px-1.5">{news} new</span>} <span aria-hidden>▾</span></span></summary>{/* said in words: a ▾ alone was missed and members switched from Settings only (26 C-31) */}
      <div className="fixed inset-x-4 top-14 md:absolute md:inset-x-auto md:left-0 md:top-full z-40 mt-1 md:w-[320px] rounded-[16px] bg-surface border border-line p-3 grid gap-2">
        <span className="text-[12.5px] font-semibold text-ink-3">Act as</span>
        {others.map((c) => (
          <ActForm key={c.id} action={switchCompanyAction} submit={`${c.name} · ${c.kind === "individual" ? "just you" : c.role}${newsOf(c)}`} tone="line" follow={false} className="[&>div]:mt-0 [&_button]:w-full [&_button]:justify-start"><input type="hidden" name="companyId" value={c.id} /></ActForm>
        ))}
      </div>
    </details>
  );
}

/** This device was moved off a company its person was removed from or left: said on every page until read, so nobody acts as the next
 *  company believing they are still on the old one (27 P-2). A form still open for the old company is refused by the act. */
function MovedNote({ from, now }: { from: string; now: string | null }) {
  return (
    <section aria-label="Company changed" className="mb-4 rounded-[16px] bg-brand-soft text-ink px-4 py-3 text-[13.5px] leading-[1.5] flex items-center justify-between gap-3 flex-wrap">
      <p><b className="font-semibold">You are no longer on {from}.</b> {now ? <>This device acts as <b className="font-semibold">{now}</b> now. Pages still open for {from} will ask you to reload.</> : <>This device acts as no company now.</>}</p>
      <ActForm action={dismissMovedAction} submit="Got it" tone="line" follow={false} className="[&>div]:mt-0"><span /></ActForm>
    </section>
  );
}

/** On every page while it lasts: what an operator decided about the company, their reason, and the one way forward. Before this the
 *  member learnt it only by trying to post, or from an email; a suspended one was told "not in a company" (G.md D3, D4). */
function StandingNote({ s }: { s: Standing }) {
  const what = s.state === "restricted"
    ? <>Posting and taking on work are off until an operator lifts it. <Link href="/help#appeal" className="underline font-semibold">Appeal it on Help</Link>.</>
    : s.state === "suspended"
      ? <>Nothing can be done as the company until an operator lifts it. Your own sign-in still works. <Link href="/help#reach" className="underline font-semibold">Write to support on Help to appeal</Link>.</>
      : <>If you think this is wrong, <Link href="/help#reach" className="underline font-semibold">write to support on Help</Link>.</>;
  return (
    <section aria-label="Your company's standing" className="mb-4 rounded-[16px] bg-brand-soft text-ink px-4 py-3 text-[13.5px] leading-[1.5]">
      <b className="font-semibold">{s.name} {s.state === "removed" ? "was removed" : `is ${s.state}`}.</b> The reason given: {s.reason}. {what}
    </section>
  );
}
