// The door of My Work: one slim strip on the dark room (the user picked it on 2026-12-01, option 9 of the looks offered for the client's
// "change it" of 2026-11-30; it was a tall dark counter headed "Which one bites first"). Left to right: the side's two tabs with their
// counts; the most pressing count (overdue, else waiting on you), what is delivered and not paid and what is at risk, each on an icon tile
// of its colour; the job that bites first as a mini brick; and its move as the page's one bright button. Cells part by hairlines and step
// in one after another.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { compact } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { WorkBoard } from "../../work-queries";
import { moveLabel, moveHref } from "./Moves";
import { SideLink } from "./SideLink";

const DAY = 86_400_000;

/** What the door says: the side, the job that bites first, the one move and the most pressing count. */
export function heroFacts(b: WorkBoard, actor: Actor) {
  const held = b.side === "held";
  const first = b.firstToAct;
  const canAct = allowed(actor, "company.act", null).ok; // a viewer is sent to read the job, not to a move it cannot make
  const act = first?.move
    ? canAct ? { label: first.move === "deliver" ? "Declare it done" : moveLabel(first.move), href: moveHref(first) } : { label: "Open the job that bites first", href: `/jobs/${first.code}` }
    : held ? { label: "Find work that is open", href: "/market" } : { label: "Post a job", href: "/jobs/new" };
  // the big figure is the most pressing true count: what is late, else what waits on you
  const lead = b.overdue > 0 ? { n: b.overdue, word: "overdue" } : { n: b.yours, word: "waiting on you" };
  return { held, first, act, lead };
}

/** The deadline of the job that bites first, as the cards say it. */
function due(deadline: Date | string | null | undefined, now: number) {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY);
  return d === 0 ? { say: "due today", over: false } : d > 0 ? { say: `due in ${d} ${d === 1 ? "day" : "days"}`, over: false } : { say: `${-d} ${d === -1 ? "day" : "days"} late`, over: true };
}

/** You are doing / You are waiting on, as two tabs with their counts; a press switches inside a view transition (./SideLink). */
function Sides({ b }: { b: WorkBoard }) {
  const tab = (side: "held" | "issued", label: string, n: number) => {
    const on = b.side === side;
    return (
      <SideLink href={`/work?side=${side}`} now={b.side} to={side}
        className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[13.5px] font-semibold whitespace-nowrap transition-colors ${on ? "bg-oink text-[#1b1420]" : "text-oink-2 hover:text-oink"}`}>
        {label}<span className={`tabular-nums text-[12px] ${on ? "opacity-70" : "opacity-60"}`}>{n}</span>
      </SideLink>
    );
  };
  return <nav aria-label="Which side" className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.07]">{tab("held", "You are doing", b.heldCount)}{tab("issued", "You are waiting on", b.issuedCount)}</nav>;
}

const svg = { width: 17, height: 17, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICON = {
  late: <svg {...svg}><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4M12 17.3h.01" /></svg>,
  move: <svg {...svg}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>,
  owed: <svg {...svg}><rect x="3" y="6" width="18" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.5" /><path d="M6.5 9.5v.01M17.5 14.5v.01" /></svg>,
  risk: <svg {...svg}><path d="M12 3 5 6v5.5c0 4.3 2.9 7.9 7 9.5 4.1-1.6 7-5.2 7-9.5V6z" /><path d="M12 9v3.5M12 15.5h.01" /></svg>,
};

/** A short money figure (£7.2k), or 0. */
function Short({ m }: { m: WorkBoard["owed"] }) {
  if (!m.lead) return <>0</>;
  const c = compact(m.lead.minor, m.lead.currency, false, true);
  return <><span className="text-[0.66em]">{c.symbol}</span>{c.figure}<span className="text-[0.66em]">{c.unit}</span></>;
}
/** What a money figure is, and the jobs priced in other currencies it leaves out. */
const moneyWord = (m: WorkBoard["owed"], word: string) => (m.others > 0 ? `${word}, plus ${m.others} other currenc${m.others === 1 ? "y" : "ies"}` : word);

/** One figure: its icon on a tile of its colour, the figure over what it is; a door to the jobs behind it when it has one. */
function Stat({ icon, hue, value, label, href, i }: { icon: React.ReactNode; hue: string; value: React.ReactNode; label: string; href?: string; i: number }) {
  const body = (
    <>
      <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[11px]" style={{ background: `color-mix(in srgb, ${hue} 26%, transparent)`, color: `color-mix(in srgb, ${hue} 60%, white)` }}>{icon}</span>
      <span className="grid min-w-0">
        <b className="font-display font-[800] text-[22px] leading-[1.05] tracking-[-0.03em] tabular-nums whitespace-nowrap text-oink">{value}</b>
        <span className="text-[12px] leading-tight truncate text-oink-2">{label}</span>
      </span>
    </>
  );
  const cls = `arrive flex items-center gap-3 px-4 lg:px-5 py-3 min-w-0 ${href ? "hover:bg-white/[0.05] transition-colors" : ""}`;
  const style = { "--delay": `${60 + i * 60}ms` } as React.CSSProperties;
  return href ? <Link href={href} scroll={false} className={cls} style={style}>{body}</Link> : <div className={cls} style={style}>{body}</div>;
}

/** The job that bites first as a mini brick: its field's rule, when it is due, its title. */
function Bites({ b }: { b: WorkBoard }) {
  const f = b.firstToAct;
  if (!f) return null;
  const d = due(f.deadline, b.now);
  return (
    <Link href={`/jobs/${f.code}`} className="relative hidden xl:grid min-w-0 max-w-[300px] gap-0.5 rounded-[12px] pl-3.5 pr-3 py-2 overflow-hidden transition-colors bg-white/[0.06] hover:bg-white/[0.1]">
      <span aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ background: f.hue_solid }} />
      <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-oink-2">Bites first{d && <span className={d.over ? "text-disputed" : ""}>· {d.say}</span>}</span>
      <span className="text-[13.5px] font-semibold truncate text-oink">{f.title}</span>
    </Link>
  );
}

export function Hero({ b, actor }: { b: WorkBoard; actor: Actor }) {
  const { held, act, lead } = heroFacts(b, actor);
  const late = b.overdue > 0;
  const stats = [
    { key: "lead", icon: late ? ICON.late : ICON.move, hue: late ? "var(--color-disputed)" : "var(--color-brand)", value: lead.n, label: lead.word, href: `/work?side=${b.side}${late ? "&band=overdue" : ""}` },
    { key: "owed", icon: ICON.owed, hue: "var(--color-verified)", value: <Short m={b.owed} />, label: moneyWord(b.owed, held ? "delivered, not yet paid" : "delivered to you, not yet paid") },
    { key: "risk", icon: ICON.risk, hue: "var(--color-gold)", value: <Short m={b.atRisk} />, label: moneyWord(b.atRisk, "at risk if you do nothing"), href: late ? `/work?side=${b.side}&band=overdue` : undefined },
  ];
  return (
    <section aria-labelledby="work-h" className="on-dark rounded-[22px] flex items-stretch flex-wrap overflow-hidden" style={{ background: "var(--color-brand-deep)", color: "var(--color-oink)" }}>
      <h1 id="work-h" className="sr-only">My Work</h1>
      <div className="flex items-center px-3 py-3"><Sides b={b} /></div>
      <div className="flex items-stretch flex-wrap divide-x divide-oline border-l border-oline">
        {stats.map((s, i) => <Stat key={s.key} i={i} icon={s.icon} hue={s.hue} value={s.value} label={s.label} href={s.href} />)}
      </div>
      <div className="flex items-center gap-3 px-3 py-3 ml-auto border-l border-oline">
        <Bites b={b} />
        <ButtonLink href={act.href}>{act.label}</ButtonLink>
      </div>
    </section>
  );
}
