// Three ways to draw My Work's door in place of "Which one bites first" (client 2026-11-30: "change it"), for the user to pick one on the
// local demos page (/demos). Each says what the door says now (the side you are reading, the most pressing count, what is owed and what is
// at risk, the job that bites first and its one move) and keeps the side switch; the one picked replaces Hero and the other two go.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { Money, PRoom, Fig } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { WorkBoard } from "../../work-queries";
import { heroFacts, MoneyFig } from "./Hero";

const DAY = 86_400_000;
/** The deadline of the job that bites first, as the cards say it. */
function due(deadline: Date | string | null | undefined, now: number) {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY);
  return d === 0 ? { say: "due today", over: false } : d > 0 ? { say: `due in ${d} ${d === 1 ? "day" : "days"}`, over: false } : { say: `${-d} ${d === -1 ? "day" : "days"} late`, over: true };
}

/** You are doing / You are waiting on, as two tabs with their counts. */
function Sides({ b, dark = false }: { b: WorkBoard; dark?: boolean }) {
  const tab = (side: "held" | "issued", label: string, n: number) => {
    const on = b.side === side;
    return (
      <Link href={`/work?side=${side}`} scroll={false} aria-current={on ? "page" : undefined}
        className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[13.5px] font-semibold transition-colors ${on ? (dark ? "bg-oink text-[#1b1420]" : "bg-ink text-paper") : dark ? "text-oink-2 hover:text-oink" : "text-ink-2 hover:text-ink"}`}>
        {label}<span className={`tabular-nums text-[12px] ${on ? "opacity-70" : "opacity-60"}`}>{n}</span>
      </Link>
    );
  };
  return <nav aria-label="Which side" className={`inline-flex items-center gap-1 p-1 rounded-full ${dark ? "bg-white/[0.07]" : "bg-sunk"}`}>{tab("held", "You are doing", b.heldCount)}{tab("issued", "You are waiting on", b.issuedCount)}</nav>;
}

/** The job that bites first as a small row: its field's rule, its title, when it is due and its price. */
function FirstJob({ b, dark = false }: { b: WorkBoard; dark?: boolean }) {
  const f = b.firstToAct;
  if (!f) return null;
  const d = due(f.deadline, b.now);
  return (
    <Link href={`/jobs/${f.code}`} className={`relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] pl-4 pr-3.5 py-3 overflow-hidden ${dark ? "bg-white/[0.07] shadow-[inset_0_0_0_1px_var(--color-oline)]" : "bg-surface shadow-[0_0_0_1px_var(--color-line)]"}`}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-[4px]" style={{ background: f.hue_solid }} />
      <span className="grid gap-0.5 min-w-0">
        <span className={`text-[11.5px] font-semibold ${dark ? "text-oink-2" : "text-ink-3"}`}>Bites first · {f.field_name}</span>
        <span className={`text-[14.5px] font-semibold leading-snug truncate ${dark ? "text-oink" : "text-ink"}`}>{f.title}</span>
      </span>
      <span className="grid justify-items-end gap-0.5">
        <Money minor={f.price} currency={f.currency} size={14} weight={800} tone={dark ? "var(--color-oink)" : undefined} />
        {d && <span className={`text-[12px] font-semibold ${d.over ? "text-disputed" : dark ? "text-oink-2" : "text-ink-2"}`}>{d.say}</span>}
      </span>
    </Link>
  );
}

/** Option 1: a light card. The side's tabs, the pressing count as the headline, the job that bites first with its move; the three
 *  figures in a sunk strip beside it. */
export function HeroNext({ b, actor }: { b: WorkBoard; actor: Actor }) {
  const { held, act, lead, claim } = heroFacts(b, actor);
  return (
    <section aria-label="My Work" className="rounded-[24px] bg-surface border border-line p-5 md:p-6 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-stretch">
      <div className="grid gap-4 content-start min-w-0">
        <Sides b={b} />
        <div className="grid gap-1">
          <h1 className="font-display font-[800] text-[30px] md:text-[38px] leading-[0.98] tracking-[-0.04em]"><span className={b.overdue > 0 ? "text-disputed" : "text-ink"}>{lead.n}</span> {lead.word}</h1>
          <p className="text-[14px] text-ink-2">{claim}</p>
        </div>
        <FirstJob b={b} />
        <div className="flex gap-2 flex-wrap"><ButtonLink href={act.href}>{act.label}</ButtonLink>{!b.firstToAct && <ButtonLink href={held ? "/market" : "/jobs/new"} tone="line">{held ? "Browse the market" : "Post a job"}</ButtonLink>}</div>
      </div>
      <div className="grid grid-cols-3 lg:grid-cols-1 rounded-[18px] bg-sunk divide-x lg:divide-x-0 lg:divide-y divide-line">
        <div className="p-4 grid content-center"><Fig size={30} value={lead.n} label={lead.word} /></div>
        <div className="p-4 grid content-center"><MoneyFig size={30} m={b.owed} label={held ? "delivered, not yet paid" : "delivered to you, not yet paid"} /></div>
        <div className="p-4 grid content-center"><MoneyFig size={30} m={b.atRisk} label="at risk if you do nothing" /></div>
      </div>
    </section>
  );
}

/** Option 2: four tiles in a row, flat panels in their own colours: what is pressing with its move, what is owed, what is at risk and the
 *  job that bites first; the name and the side's tabs over them. */
export function HeroTiles({ b, actor }: { b: WorkBoard; actor: Actor }) {
  const { held, first, act, lead } = heroFacts(b, actor);
  const d = first ? due(first.deadline, b.now) : null;
  const tile = "rounded-[20px] p-4 grid content-between gap-3 min-h-[148px] min-w-0";
  const risky = !!b.atRisk.lead;
  return (
    <section aria-label="My Work" className="grid gap-4">
      <div className="flex items-end justify-between gap-x-4 gap-y-3 flex-wrap">
        <h1 className="font-display font-[800] text-[28px] md:text-[34px] leading-none tracking-[-0.035em]">My Work</h1>
        <Sides b={b} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={tile} style={{ background: b.overdue > 0 ? "var(--color-disputed-room)" : "color-mix(in srgb, var(--color-brand) 14%, var(--color-surface))" }}>
          <Fig size={36} value={lead.n} label={lead.word} />
          <ButtonLink href={act.href} size="sm">{act.label}</ButtonLink>
        </div>
        <div className={tile} style={{ background: "var(--color-verified-room)" }}>
          <span className="text-[12.5px] font-semibold text-ink-2">{held ? "Owed to you" : "You owe"}</span>
          <MoneyFig size={30} m={b.owed} label="delivered, not yet paid" />
        </div>
        <div className={tile} style={{ background: risky ? "color-mix(in srgb, var(--color-gold) 16%, var(--color-surface))" : "var(--color-sunk)" }}>
          <span className="text-[12.5px] font-semibold text-ink-2">At risk</span>
          <MoneyFig size={30} m={b.atRisk} label="if you do nothing" />
        </div>
        {first ? (
          <Link href={`/jobs/${first.code}`} className={`${tile} relative overflow-hidden bg-surface shadow-[0_0_0_1px_var(--color-line)] hover:shadow-[0_0_0_1.5px_var(--color-ink-3)] transition-shadow`}>
            <span aria-hidden className="absolute inset-y-0 left-0 w-[4px]" style={{ background: first.hue_solid }} />
            <span className="text-[12.5px] font-semibold text-ink-2">Bites first</span>
            <span className="grid gap-1 min-w-0">
              <span className="text-[14.5px] font-semibold leading-snug text-ink line-clamp-2">{first.title}</span>
              <span className="flex items-center justify-between gap-2 text-[12px]"><span className={`font-semibold ${d?.over ? "text-disputed" : "text-ink-2"}`}>{d?.say ?? "no deadline"}</span><Money minor={first.price} currency={first.currency} size={13} weight={800} /></span>
            </span>
          </Link>
        ) : (
          <div className={`${tile} bg-sunk`}><span className="text-[12.5px] font-semibold text-ink-2">Bites first</span><span className="text-[14px] text-ink-2">Nothing waits on you right now.</span></div>
        )}
      </div>
    </section>
  );
}

/** Option 3: the dark door kept, its headline the count itself ("2 jobs overdue", "Nothing waits on you"), the job that bites first under
 *  it with the move, and the three figures in a column parted by hairlines. */
export function HeroHeadline({ b, actor }: { b: WorkBoard; actor: Actor }) {
  const { held, act, lead } = heroFacts(b, actor);
  const say = lead.n > 0 ? <><span className="text-brand">{lead.n} {lead.n === 1 ? "job" : "jobs"}</span> {lead.word}</> : <>Nothing waits on you</>;
  return (
    <PRoom tone="dark" className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-center">
      <div className="grid gap-4 min-w-0">
        <Sides b={b} dark />
        <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[32px] md:text-[44px] [text-wrap:balance]">{say}</h1>
        <FirstJob b={b} dark />
        <div className="flex gap-2 flex-wrap"><ButtonLink href={act.href}>{act.label}</ButtonLink></div>
      </div>
      <div className="grid divide-y divide-oline rounded-[18px] shadow-[inset_0_0_0_1px_var(--color-oline)]">
        <div className="px-5 py-4"><Fig size={30} value={lead.n} label={lead.word} /></div>
        <div className="px-5 py-4"><MoneyFig size={30} m={b.owed} label={held ? "delivered, not yet paid" : "delivered to you, not yet paid"} /></div>
        <div className="px-5 py-4"><MoneyFig size={30} m={b.atRisk} label="at risk if you do nothing" /></div>
      </div>
    </PRoom>
  );
}
