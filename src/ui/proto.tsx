// The prototype's visual kit (pantara1.vercel.app, legacy/src/components/{prim,Room,draw,brick}.tsx), ported onto this app's data
// without motion-plus: rooms of one colour with hard cuts, big figures with a quiet label, state marks that carry the eight-state
// palette, field marks in the field's own hue, the deadline bar that depletes, cards whose left rule is the field. Server-safe; the
// live clock and the lit room are in proto-client.tsx. Inks on a coloured room are the hue's own deep, never a transparent copy.
import Form from "next/form";
import Link from "next/link";
import { ActiveSlide } from "./fx/ActiveSlide";
import { clsx } from "clsx";
import { Countdown, Lit } from "./proto-client";
import { Approx } from "./Approx";
import { fieldIcon } from "./field-icons";
import { Count, GaugeDial, HueBars, TrendArea } from "./Charts";
import { Reveal } from "./motion";

export type Hue = { solid: string; room: string; deep: string };

/** The eight states a job can be seen in, in the prototype's palette; this app's states map onto them. */
export const STATE_HUE: Record<string, Hue & { label: string; means: string }> = {
  draft:       { solid: "#98a2b3", room: "#eef0f3", deep: "#5b6472", label: "Draft",       means: "Not posted yet" },
  open:        { solid: "#5f7392", room: "#eaeef5", deep: "#3a475a", label: "Open",        means: "Nobody has taken this yet" },
  accepted:    { solid: "#ff4d2e", room: "#ffe9e3", deep: "#a32c17", label: "Taken",       means: "Somebody is doing it now" }, // not "Held": held is what money is (walkthrough 2026-10-17)
  delivered:   { solid: "#f0a020", room: "#fdf0db", deep: "#8f5f13", label: "Delivered",   means: "Done, waiting on the other side's tick" },
  confirmed:   { solid: "#12b76a", room: "#ddf6ea", deep: "#0a6e40", label: "Both ticked", means: "Both sides ticked it" },
  paid:        { solid: "#0a6e40", room: "#ddf6ea", deep: "#0a6e40", label: "Settled",     means: "Both ticked, and the money moved" },
  disputed:    { solid: "#e02b54", room: "#fce3e9", deep: "#8c1a34", label: "Disputed",    means: "Frozen until an operator decides" },
  expired:     { solid: "#98a2b3", room: "#eef0f3", deep: "#5b6472", label: "Expired",     means: "The deadline passed with nobody on it" },
  handed_back: { solid: "#98a2b3", room: "#eef0f3", deep: "#5b6472", label: "Handed back", means: "The holder gave it back; it is open again" },
  withdrawn:   { solid: "#98a2b3", room: "#eef0f3", deep: "#5b6472", label: "Withdrawn",   means: "The poster took it down" },
};
/** The ink a solid can carry: dark ink where it reaches 4.5:1 against the colour, else white (legacy/src/lib/palette.ts inkOn). */
export function inkOn(bg: string): string {
  const m = bg.match(/#?([0-9a-fA-F]{6})/);
  if (!m) return "#fff";
  const n = parseInt(m[1]!, 16);
  const ch = (x: number) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
  const INK = 0.00773; // the ink, #1b1420
  // the ink as a literal: a colour's solid is the same in both themes, and the night flips --color-ink to white (2026-11-18)
  return (Math.max(L, INK) + 0.05) / (Math.min(L, INK) + 0.05) >= 4.5 ? "#1b1420" : "#fff";
}
export const stateHue = (state: string): Hue & { label: string; means: string } => STATE_HUE[state] ?? STATE_HUE.draft!;

/** The order a job travels in, for the strip on Home and the timeline on a job. */
export const JOURNEY = [
  { state: "open", who: "Nobody has taken this yet" },
  { state: "accepted", who: "Somebody is doing it now" },
  { state: "delivered", who: "Done, waiting on the other party's tick" },
  { state: "confirmed", who: "Both parties ticked it" },
  { state: "paid", who: "Both ticked, and paid" },
] as const;

export const cx = clsx;

/** A public code (J-PRAAACT, P-RJAAAAE, INV-2026-00003): mono, and one word that never breaks at its hyphen (26 V-5). */
export function Code({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={clsx("font-mono whitespace-nowrap", className)}>{children}</span>;
}
const CODE_RE = /\b((?:J|P|PT|S|HD|TK|RP|CO|INV)-[A-Z0-9]+(?:-[0-9]+)?)\b/g;
/** A sentence with any public codes in it held whole, so "settled on J-" never ends a line before "PRAAACE" (26 V-5). */
export function Unbroken({ text }: { text: string }) {
  const parts = text.split(CODE_RE);
  return <>{parts.map((p, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{p}</span> : p))}</>;
}

/** Compact money: £31,600 → "£31.6k"; the unit drawn smaller and quieter is the product's money grammar. Under £10,000 the figure is
 *  exact (£1,755, £12.50): a rounded £1.8k beside a £1,755 payout told an operator to send £45 too much (design/21 walkthrough). */
export function compact(minor: bigint | number | string, currency = "GBP", exact = false, /** a headline total, never an amount anyone sends: £9.7k fits a phone */ short = false): { figure: string; unit: string; symbol: string; negative: boolean } {
  const n = Number(minor) / 100; const negative = n < 0; const v = Math.abs(n);
  const symbol = currency === "GBP" ? "£" : currency === "EUR" ? "€" : currency === "USD" ? "$" : "";
  const suffix = currency === "USDC" ? " USDC" : "";
  const f = (x: number, d: number) => (Number.isInteger(x) || d === 0 ? String(Math.round(x)) : x.toFixed(d).replace(/\.?0+$/, ""));
  if (exact || (v < 10_000 && !(short && v >= 1_000))) return { figure: v.toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }), unit: suffix, symbol, negative };
  // past a thousand million the unit is "bn", and the figure keeps its separators: "£10000000m" read as ten million million (26 V-4)
  const g = (x: number, d: number) => Number(f(x, d)).toLocaleString("en-GB", { maximumFractionDigits: d });
  if (v >= 1_000_000_000) return { figure: g(v / 1_000_000_000, v >= 10_000_000_000 ? 1 : 2), unit: "bn" + suffix, symbol, negative };
  if (v >= 1_000_000) return { figure: f(v / 1_000_000, v >= 10_000_000 ? 1 : 2), unit: "m" + suffix, symbol, negative };
  if (v >= 1_000) return { figure: f(v / 1_000, v >= 100_000 ? 0 : 1), unit: "k" + suffix, symbol, negative };
  return { figure: f(v, v < 100 ? 2 : 0), unit: suffix, symbol, negative };
}

/* ── Rooms and type ───────────────────────────────────────────────────────── */

type Tone = "paper" | "dark" | "brand" | "sunk" | "soft" | "hue";
const ROOM: Record<Exclude<Tone, "hue">, { bg: string; fg: string; ink2: string; ink3: string; line: string }> = {
  paper: { bg: "var(--color-surface)", fg: "var(--color-ink)", ink2: "var(--color-ink-2)", ink3: "var(--color-ink-3)", line: "var(--color-line)" },
  dark:  { bg: "var(--color-brand-deep)", fg: "var(--color-oink)", ink2: "var(--color-oink-2)", ink3: "var(--color-oink-3)", line: "var(--color-oline)" },
  brand: { bg: "var(--color-brand)", fg: "var(--color-ink)", ink2: "var(--color-ink)", ink3: "var(--color-brand-ink)", line: "rgba(0,0,0,.18)" },
  sunk:  { bg: "var(--color-sunk)", fg: "var(--color-ink)", ink2: "var(--color-ink-2)", ink3: "var(--color-ink-3)", line: "var(--color-line)" },
  soft:  { bg: "var(--color-brand-soft)", fg: "var(--color-ink)", ink2: "var(--color-brand-ink)", ink3: "var(--color-brand-ink)", line: "rgba(0,0,0,.08)" },
};

/** A room: one colour, hard cuts, 40px corners. `tone="hue"` paints a field's or a state's room with its deep as the ink. `lit` answers the pointer (dark rooms). */
export function PRoom({ children, tone = "paper", hue, lit, className, style, as: Tag = "section", id, flush }: { children: React.ReactNode; tone?: Tone; hue?: Hue; lit?: boolean; className?: string; style?: React.CSSProperties; as?: "section" | "div" | "article" | "header"; id?: string; flush?: boolean }) {
  // a field's or a state's room wears .hroom (globals.css): its room and deep on paper, a dark panel tinted with it at night. Its colours go
  // in as variables, not paint: an inline paint could not be restyled for the night, and the pastel room glared on the dark (2026-11-18)
  if (tone === "hue" && hue) {
    const vars = { "--tile-room": hue.room, "--tile-solid": hue.solid, "--tile-deep": hue.deep } as React.CSSProperties;
    return <Tag id={id} className={clsx("hroom rounded-[40px]", !flush && "px-6 py-7 md:px-10 md:py-9", className)} style={{ ...vars, ...style }}>{children}</Tag>;
  }
  const t = ROOM[tone === "hue" ? "paper" : tone];
  const vars = { "--room-bg": t.bg, "--room-ink": t.fg, "--room-ink-2": t.ink2, "--room-ink-3": t.ink3, "--room-line": t.line } as React.CSSProperties;
  // a lit room paints its colour on the light's own box: on the room itself it covered the light, and the hero sat flat (unlike the prototype)
  // on-dark marks a dark room for the stylesheets that read it (the operator shell); no glow and no grain on it (2026-11-23: flat tints)
  const body = <Tag id={id} className={clsx("rounded-[40px]", !flush && "px-6 py-7 md:px-10 md:py-9", tone === "dark" && "on-dark", className)} style={{ background: lit ? undefined : t.bg, color: t.fg, ...vars, ...style }}>{children}</Tag>;
  return lit ? <Lit className="rounded-[40px]" style={{ background: t.bg }}>{body}</Lit> : body;
}

/** The smallest line of type: a label over a figure or a section. */
// a small label in the body face, sentence case: no spaced capitals anywhere (user 2026-11-25; Home, My Work and the Market first)
export function Label({ children, className, tone }: { children: React.ReactNode; className?: string; tone?: string }) {
  return <div className={clsx("text-[13px] font-semibold", className)} style={{ color: tone ?? "var(--room-ink-3, var(--color-ink-3))" }}>{children}</div>;
}

/** A heading with its one-line claim under it. */
export function H({ children, sub, level = 2, className, right, mark }: { children: React.ReactNode; sub?: React.ReactNode; level?: 1 | 2 | 3; className?: string; right?: React.ReactNode; mark?: string }) {
  const Tag = (`h${level}` as "h1" | "h2" | "h3");
  const size = level === 1 ? "text-[32px] md:text-[44px]" : level === 2 ? "text-[24px] md:text-[30px]" : "text-[17px]";
  // a page title and a section heading stay in the display face; a band heading is set in the body face, heavy, as the prototype sets it (prim.tsx H)
  const face = level === 3 ? "font-sans font-[650] leading-[1.1] tracking-[-0.025em]" : "font-display font-[800] leading-[0.95] tracking-[-0.035em]";
  return (
    <div className={clsx("flex items-end justify-between gap-4 flex-wrap", className)}>
      <div className="grid gap-1 min-w-0">
        <Tag className={clsx(face, "flex items-center gap-2", size)}>{level === 2 && <span aria-hidden className="sec-mark" style={mark ? ({ "--mark": mark } as React.CSSProperties) : undefined} />}{children}</Tag>
        {/* under a page title the line is the prototype's lead (Doorway: 17.5px, 1.4); under a section, its 13px claim */}
        {sub && <p className={level === 1 ? "text-[15px] md:text-[17.5px] leading-[1.4] max-w-[52ch] mt-1" : "text-[13.5px]"} style={{ color: "var(--room-ink-2, var(--color-ink-2))" }}>{sub}</p>}
      </div>
      {right && <div className="flex gap-2 items-center flex-wrap">{right}</div>}
    </div>
  );
}

/** A figure: the number large, its prefix and unit smaller but the same ink (hamilton/uiexperiment: the size carries the hierarchy;
 *  the dim grey read as greyed-out on the dark doors), the label under it. */
export function Fig({ value, label, prefix, unit, size = 32, tone, sub, className, money }: { value: React.ReactNode; label?: React.ReactNode; prefix?: string; unit?: string; size?: number; tone?: string; sub?: React.ReactNode; className?: string; /** the figure as money: said about in the member's currency beneath, when that is another */ money?: { minor: bigint | number | string; currency: string } }) {
  return (
    <div className={clsx("grid gap-0.5 min-w-0", className)}>
      <span className="font-display font-[800] tracking-[-0.03em] leading-none whitespace-nowrap" style={{ fontSize: size, color: tone }}>
        {/* no colour of their own: they inherit the figure's ink, so £ and k are as white as the number on a dark door; a number counts up */}
        {prefix && <span style={{ fontSize: Math.round(size * 0.62) }}>{prefix}</span>}{typeof value === "number" ? <Count value={value} /> : value}{unit && <span style={{ fontSize: Math.round(size * 0.62), marginLeft: 1 }}>{unit}</span>}
      </span>
      {label && <span className="text-[12.5px]" style={{ color: "var(--room-ink-2, var(--color-ink-2))" }}>{label}</span>}
      {money && <Approx minor={money.minor} currency={money.currency} style={{ fontSize: 12.5, fontWeight: 600, color: "var(--room-ink-2, var(--color-ink-2))" }} />}
      {sub && <span className="text-[11.5px]" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>{sub}</span>}
    </div>
  );
}

/** Money as a figure. */
export function Money({ minor, currency = "GBP", size = 15, weight = 700, tone, className, exact }: { minor: bigint | number | string; currency?: string; size?: number; weight?: number; tone?: string; className?: string; /** every penny, at any size: amounts someone sends or is sent */ exact?: boolean }) {
  const m = compact(minor, currency, exact);
  return <span className={clsx("whitespace-nowrap tracking-[-0.03em]", className)} style={{ fontSize: size, fontWeight: weight, color: tone }}>
    <span style={{ fontSize: Math.round(size * 0.78) }}>{m.negative ? "−" : ""}{m.symbol}</span>{m.figure}<span style={{ fontSize: Math.round(size * 0.78) }}>{m.unit}</span>
    {/* about what it is in the member's currency, when that is another one (Settings, "Currency") */}
    <Approx minor={minor} currency={currency} style={{ fontSize: Math.max(11, Math.round(size * (size > 24 ? 0.36 : 0.8))), fontWeight: 500, letterSpacing: 0, color: "var(--room-ink-3, var(--color-ink-3))" }} />
  </span>;
}

/* ── Marks and chips ──────────────────────────────────────────────────────── */

/** The state of a job, in its hue, with the meaning on hover or beside it. */
export function StateMark({ state, size = "md", showMeaning, className }: { state: string; size?: "sm" | "md"; showMeaning?: boolean; className?: string }) {
  const h = stateHue(state);
  return (
    // its colours as variables, not paint: .state-mark (globals.css) wears the room on paper and a dark tint of the state at night
    <span data-state={state} title={showMeaning ? undefined : h.means} className={clsx("state-mark inline-flex items-center gap-1.5 rounded-full font-semibold max-w-full min-w-0 overflow-hidden", size === "sm" ? "h-5 px-2 text-[11px]" : "h-6 px-2.5 text-[11.5px]", className)} style={{ "--st-room": h.room, "--st-deep": h.deep, "--st-solid": h.solid } as React.CSSProperties}>
      <span aria-hidden className="w-[3px] h-[10px] rounded-[2px] shrink-0" style={{ background: h.solid }} />
      <span className="whitespace-nowrap">{h.label}</span>
      {showMeaning && <span className="font-normal truncate">· {h.means}</span>}
    </span>
  );
}

/** A field, as the two-letter mark in its hue, with the name when asked. */
export function FieldMark({ id, name, hue, size = 24, withName, href }: { id: string; name?: string; hue: Hue; size?: number; withName?: boolean; href?: string }) {
  // the field's own drawing where one exists (ui/field-icons); a field without one keeps its two letters, so new fields never break
  const icon = fieldIcon(id);
  const inner = (
    <span className="inline-flex items-center gap-2 min-w-0" style={{ minWidth: size }}>{/* never narrower than its mark, beside a long title (My Work QA, 13 Nov) */}
      <span title={name ?? undefined} className="relative grid place-items-center rounded-[7px] font-mono font-bold shrink-0" style={{ width: size, height: size, fontSize: Math.round(size * 0.46), background: hue.room, color: hue.deep }}>
        {icon ? <svg aria-hidden width={Math.round(size * 0.68)} height={Math.round(size * 0.68)} viewBox="0 0 24 24">{icon}</svg> : id}
        {/* the box is relative so this absolute label cannot escape a scrolling row (QA 2026-12-10 #1) */}
        {icon && <span className="sr-only">{id}</span>}
      </span>
      {withName && name && <span className="hue-ink text-[13px] font-semibold truncate" style={{ "--hue-ink": hue.deep } as React.CSSProperties}>{name}</span>}
    </span>
  );
  return href ? <Link href={href} className="hover:opacity-90">{inner}</Link> : inner;
}

/** A chip: a fact when it has no door, a door when it has an href; a hue paints it in the field's room. */
export function Chip({ children, href, active, hue, count, tone, className, file, scroll, slide, tint = true }: { children: React.ReactNode; href?: string; active?: boolean; hue?: Hue; /** false: an unpicked field chip stays quiet, its colour only the bar (a long filter row is not a rainbow, 2026-11-25) */ tint?: boolean; count?: number; tone?: "quiet" | "solid" | "brand"; className?: string; file?: boolean; scroll?: boolean; /** a row of chips that share one active fill, which slides between them */ slide?: string}) {
  // a chip with `active` is a filter or lens on the page it sits on, so it keeps the reader's place (PR #2); a chip that opens
  // another page while marking a state must pass scroll explicitly, or that page opens at the old position
  const linkScroll = scroll ?? (active === undefined ? undefined : false);
  // the picked state is persimmon with ink on it (hamilton/uiexperiment: one interactive colour), the literal ink because the night
  // room flips --color-ink to white and white on persimmon fails AA (design/11); a picked field keeps its own deep, a hue means a field
  const style: React.CSSProperties | undefined = active && hue ? { background: hue.deep, color: hue.room } : active ? { background: "var(--color-brand)", color: "#1b1420" } : tone === "solid" ? { background: "var(--color-ink)", color: "var(--color-paper)" } : tone === "brand" ? { background: "var(--color-brand)", color: "#1b1420" } : hue && tint ? { background: hue.room, color: hue.deep } : undefined;
  // a row of chips sharing `slide` passes one active fill between them: the picked chip's own colour, sliding to the next pick
  const sliding = !!(slide && active && href && !file && style);
  const inner = <>{sliding && <ActiveSlide id={slide!} color={style?.background as string} />}{hue && <span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: active ? hue.room : hue.solid }} />}{children}{count !== undefined && <span className="font-medium text-[11.5px]">{count}</span>}</>;
  // the quiet chip hovers in the brand tint, by class so the hover can win (an inline background outranks any hover rule)
  const cls = clsx("inline-flex items-center gap-1.5 min-h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap", !style && "bg-sunk text-ink-2", !style && href && "hover:bg-[color:var(--tint-brand)] hover:text-ink", sliding && "relative isolate", className);
  if (href && file) return <a href={href} download className={cls} style={style}>{inner}</a>;
  return href ? <Link href={href} scroll={linkScroll} aria-current={active ? "true" : undefined} className={cls} style={sliding ? { color: style?.color } : style}>{inner}</Link> : <span className={cls} style={style}>{inner}</span>;
}

/* ── Bars and clocks ──────────────────────────────────────────────────────── */

/** The deadline bar: what is used up of the time a job had, red past the end. The used part runs out from the start once the bar is seen
 *  (ui/motion Reveal); the clock beside it is the live part. */
export function Deplete({ from, to, height = 6, hue, className }: { from: string | Date | null | undefined; to: string | Date | null | undefined; height?: number; hue?: string; className?: string }) {
  if (!to) return null;
  // eslint-disable-next-line react-hooks/purity -- the bar is a snapshot of the moment the page was rendered; the clock beside it is the live part
  const now = Date.now();
  const start = from ? new Date(from).getTime() : now - 7 * 86400_000;
  const end = new Date(to).getTime();
  const total = Math.max(1, end - start); const used = Math.min(1, Math.max(0, (now - start) / total));
  const over = now > end;
  return (
    <Reveal className={clsx("w-full rounded-full overflow-hidden", className)} style={{ height, background: over ? "var(--color-disputed-room)" : "var(--room-line, var(--color-line))" }} role="img" aria-label={over ? "past the deadline" : `${Math.round(used * 100)}% of the time used`}>
      <div className="grow-x h-full rounded-full" style={{ width: `${over ? 100 : used * 100}%`, background: over ? "var(--color-disputed)" : hue ?? "var(--color-brand)" }} />
    </Reveal>
  );
}

/** The sentence a deadline makes: days while there are days, the live clock only in the last two, the same on every surface
 *  ("44d 09:31:18 left" on the Wire beside "19 days left" on a card, 26 V-24); sans with tabular figures, not mono (26 V-6). */
export function Clock({ to, fallback, className }: { to: string | Date | null | undefined; fallback: string; className?: string }) {
  if (!to) return <span className={className}>{fallback}</span>;
  // eslint-disable-next-line react-hooks/purity -- a snapshot of the moment the page was rendered; the clock is the live part
  const ms = new Date(to).getTime() - Date.now();
  const days = Math.floor(Math.abs(ms) / 86400_000);
  if (!Number.isNaN(ms) && ms > 0 && days >= 2) return <span className={clsx("whitespace-nowrap", className)}>{days} days left</span>;
  if (!Number.isNaN(ms) && ms < 0 && days >= 1) return <span className={clsx("whitespace-nowrap", className)}>{days} {days === 1 ? "day" : "days"} over</span>;
  return <Countdown at={to} fallback={fallback} className={clsx("text-[12px] whitespace-nowrap", className)} />;
}

/** A bar of segments that sum to a whole, each in its hue, with a legend that prints the sum out loud. Once seen the segments grow in turn
 *  from the left (ui/motion Reveal). */
export function StackBar({ parts, total, height = 16, legend = true, className, scroll }: { parts: { label: string; value: number; hue: string; href?: string }[]; total?: number; height?: number; legend?: boolean; className?: string; scroll?: boolean }) {
  const sum = total ?? parts.reduce((t, p) => t + p.value, 0);
  return (
    <Reveal className={clsx("grid gap-2", className)}>
      <div className="flex gap-[3px]" style={{ height }}>
        {parts.filter((p) => p.value > 0).map((p, i) => <span key={p.label} title={`${p.label} ${p.value}`} className="grow-x rounded-full min-w-[6px]" style={{ flex: p.value / (sum || 1), background: p.hue, "--i": i } as React.CSSProperties} />)}
        {sum === 0 && <span aria-hidden className="flex-1 rounded-full" style={{ background: "var(--room-line, var(--color-line))" }} />}{/* an empty track, so a whole of nothing still reads as a bar */}
      </div>
      {legend && <div className="flex gap-x-4 gap-y-1 flex-wrap text-[12px]" style={{ color: "var(--room-ink-2, var(--color-ink-2))" }}>
        {parts.map((p) => { const i = <><span aria-hidden className="inline-block w-[3px] h-[10px] rounded-[2px] mr-1.5 align-middle" style={{ background: p.hue }} />{p.label} <b style={{ color: "var(--room-ink, var(--color-ink))" }}>{p.value}</b></>; return p.href ? <Link key={p.label} href={p.href} scroll={scroll} className="hover:underline">{i}</Link> : <span key={p.label}>{i}</span>; })}
        {total === undefined && <span className="ml-auto">{sum} in all</span>}
      </div>}
    </Reveal>
  );
}

/** Columns: one bar per label, the tallest sets the scale, each a door when it has one. */
export function Columns({ items, height = 72, className }: { items: { label: string; value: number; hue: string; href?: string }[]; height?: number; className?: string }) {
  return <div className={className}><HueBars items={items} height={height} /></div>;
}

/** Bars that carry their own count inside, at the top of each bar in the ink its colour carries (user 2026-11-25: "numbers should be inside
 *  the graph"); its short label under it, its whole name on hover. A bar is never shorter than its number. */
export function ValueBars({ items, height = 132 }: { items: { label: string; value: number; hue: string; href?: string; name?: string }[]; height?: number }) {
  const max = Math.max(1, ...items.map((it) => it.value));
  return (
    // the column under the pointer widens and wears a ring in its colour, the others step back (globals .col-bars, user 2026-12-01); each
    // column carries its own name under it, so a widened one keeps its name
    // a picture when nothing in it is pressed; with links each bar is its own named link (axe: no control inside role="img")
    // once seen each column rises out of its foot in turn, its number riding up inside it, never squashed (ui/motion Reveal, .bar-rise)
    <Reveal className="col-bars flex items-end gap-1.5" style={{ height: height + 19 }} {...(items.some((it) => it.href) ? {} : { role: "img", "aria-label": items.map((it) => `${it.name ?? it.label}: ${it.value}`).join(", ") })}>
      {items.map((it, i) => {
        const bar = (
          <>
            <span aria-hidden className="bar-rise flex w-full justify-center pt-1.5 rounded-t-[9px] rounded-b-[4px] text-[12px] font-bold tabular-nums" style={{ height: Math.max(28, Math.round((it.value / max) * height)), background: it.hue, color: inkOn(it.hue), "--i": i, "--seg": it.hue } as React.CSSProperties}>{it.value}</span>
            <span aria-hidden className="fade-in block mt-2 truncate text-center text-[11px] font-medium leading-[11px]" style={{ color: "var(--room-ink-3, var(--color-ink-3))", "--i": i } as React.CSSProperties}>{it.label}</span>
          </>
        );
        return it.href
          ? <Link key={it.label} href={it.href} title={it.name ?? it.label} aria-label={`${it.name ?? it.label}: ${it.value}`} className="col-bar min-w-0 flex flex-col justify-end">{bar}</Link>
          : <span key={it.label} title={it.name ?? it.label} className="col-bar min-w-0 flex flex-col justify-end">{bar}</span>;
      })}
    </Reveal>
  );
}

/** A line over time, with its area under it; a flat line when there is one point. A null is a week with nothing in it, not a zero:
 *  the line lifts there and starts again, as the prototype's Area does (legacy draw.tsx), instead of dropping to the floor and back. */
export function Area({ points, height = 90, hue = "var(--color-brand)", className, note, labels, prefix }: { points: (number | null)[]; height?: number; hue?: string; className?: string; note?: React.ReactNode; /** each point's name in the tooltip */ labels?: string[]; /** before each value in the tooltip, a currency symbol */ prefix?: string }) {
  const w = 600; const n = Math.max(1, points.length - 1);
  const real = points.filter((v): v is number => v !== null);
  const max = Math.max(1, ...real); const min = Math.min(0, ...real);
  const y = (v: number) => height - ((v - min) / (max - min || 1)) * (height - 6) - 3;
  const x = (i: number) => (i / n) * w;
  // the runs of weeks with something in them, each its own stroke and its own fill
  const runs: { i: number; v: number }[][] = [];
  points.forEach((v, i) => { if (v === null) return; const last = runs[runs.length - 1]; if (last && last[last.length - 1]!.i === i - 1) last.push({ i, v }); else runs.push([{ i, v }]); });
  const one = points.length === 1 && real.length === 1;
  if (real.length > 1 && real.length === points.length) return (
    <div className={clsx("grid gap-2", className)}>
      <TrendArea points={real} height={height} hue={hue} labels={labels} prefix={prefix} />
      {note && <div className="font-mono text-[10.5px] flex justify-between gap-x-3 gap-y-1 flex-wrap" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>{note}</div>}
    </div>
  );
  return (
    <div className={clsx("grid gap-2", className)}>
      {/* drawn from the left once seen, as the Bklit area above reveals (ui/motion Reveal, .clip-x) */}
      <Reveal><svg viewBox={`0 0 ${w} ${height}`} className="clip-x w-full block" style={{ height }} preserveAspectRatio="none" role="img" aria-label={`${points.length} points${real.length < points.length ? `, ${points.length - real.length} with nothing` : ""}`}>
        {!one && runs.map((r) => {
          if (r.length === 1) { const p = r[0]!; return <line key={p.i} x1={Math.max(0, x(p.i) - 4)} x2={Math.min(w, x(p.i) + 4)} y1={y(p.v)} y2={y(p.v)} stroke={hue} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />; }
          const d = r.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.i)},${y(p.v)}`).join(" ");
          return <g key={r[0]!.i}><path d={`${d} L${x(r[r.length - 1]!.i)},${height} L${x(r[0]!.i)},${height} Z`} fill={hue} opacity="0.12" /><path d={d} fill="none" stroke={hue} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></g>;
        })}
        {one && <line x1="0" x2={w} y1={y(real[0]!)} y2={y(real[0]!)} stroke={hue} strokeWidth="2" vectorEffect="non-scaling-stroke" />}
      </svg></Reveal>
      {note && <div className="font-mono text-[10.5px] flex justify-between gap-x-3 gap-y-1 flex-wrap" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>{note}</div>}
    </div>
  );
}

/** A dial: a figure in a ring that fills to its share. */
export function Dial({ value, max = 100, size = 120, hue = "var(--color-verified)", label, sub }: { value: number; max?: number; size?: number; hue?: string; label?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-1">
      <div role="img" aria-label={`${value} of ${max}`}><GaugeDial value={value} max={max} size={size} hue={hue} /></div>
      {label && <span className="text-[12.5px]" style={{ color: "var(--room-ink-2, var(--color-ink-2))" }}>{label}</span>}
      {sub && <span className="text-[11.5px]" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>{sub}</span>}
    </div>
  );
}

/* ── Cards ────────────────────────────────────────────────────────────────── */

/** A job card: the left rule is the field, the mark is the state, the price sits at the right, the deadline bar runs under it. */
export function JobCard({ code, title, state, field, price, currency = "GBP", deadline, from, by, byHref, href, note, move, waiting, action, wide, className, children, tags }: {
  code: string; title: string; state: string; field: { id: string; name?: string; hue: Hue }; price?: bigint | number | string | null; currency?: string; deadline?: string | Date | null; from?: string | Date | null;
  by?: React.ReactNode; byHref?: string; href: string; note?: React.ReactNode; action?: React.ReactNode; wide?: boolean; className?: string; children?: React.ReactNode;
  /** small facts that sit on the code's line (a demo mark, how many looked) */ tags?: React.ReactNode;
  /** what the viewer must do next, drawn in the state's room so it reads first after the title */ move?: React.ReactNode;
  /** what the job waits on that is not the viewer (the poster's funding), drawn quiet where the move would be */ waiting?: React.ReactNode;
}) {
  const h = stateHue(state);
  const who = by && (byHref ? <Link href={byHref} className="hover:underline truncate min-w-0 font-semibold" style={{ color: "var(--color-ink-2)" }}>{by}</Link> : <span className="truncate min-w-0">{by}</span>);
  return (
    // one card, three volumes: the price is the figure, the title is the claim, everything else is small (design/21 rule 4)
    // a column, the clock and the buttons at its foot: cards side by side in a row end level, whatever their titles run to
    <article className={clsx("relative rounded-[20px] bg-surface p-5 flex flex-col gap-3 h-full min-w-0", wide && "md:col-span-2", state === "paid" && "bg-sunk", className)} style={{ boxShadow: `inset 5px 0 0 ${field.hue.solid}` }}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="flex items-center gap-2 min-w-0">
          <FieldMark id={field.id} hue={field.hue} size={22} />
          {field.name && <span className="hue-ink text-[12.5px] font-semibold truncate" style={{ "--hue-ink": field.hue.deep } as React.CSSProperties}>{field.name}</span>}
        </span>
        <StateMark state={state} size="sm" className="shrink-0" />
      </div>
      <div className="grid gap-1.5 min-w-0">
        {price !== undefined && price !== null && <Money minor={price} currency={currency} size={28} weight={800} className="font-display leading-none" />}
        <Link href={href} className="font-display font-[800] tracking-[-0.03em] leading-[1.08] text-[18px] hover:underline [overflow-wrap:anywhere]" style={{ color: "var(--color-ink)" }}>{title}</Link>
        <span className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-[11.5px]" style={{ color: "var(--color-ink-3)" }}><Code>{code}</Code>{tags}</span>
      </div>
      {children}
      {move && <p className="rounded-[12px] px-3 py-2 text-[12.5px] font-semibold" style={{ background: h.room, color: h.deep }}>Your move: {move}</p>}
      {!move && waiting && <p className="rounded-[12px] px-3 py-2 text-[12.5px] bg-sunk text-ink-2">Waiting for {waiting}</p>}
      <div className="mt-auto grid gap-3 min-w-0">
      {deadline && <div className="grid gap-1.5"><Deplete from={from} to={deadline} hue={h.solid} /><div className="flex justify-between gap-3 text-[12px]" style={{ color: "var(--color-ink-3)" }}><TimeLeft to={deadline} fallback={note ? String(note) : "due"} />{who}</div></div>}
      {!deadline && (note || by) && <div className="flex justify-between gap-3 text-[12px]" style={{ color: "var(--color-ink-3)" }}><span>{note}</span>{who}</div>}
      {action && <div className="flex gap-2 flex-wrap items-start pt-1 empty:hidden">{action}</div>}
      </div>
    </article>
  );
}

/** The prototype's tile (legacy/src/components/Room.tsx Tile): a card in its field's colour, 212 wide, the title on top, the figure at
 *  the foot, a faint block of the field's solid in the corner; it lifts under the pointer and lands when pressed (.hoverable). */
export function Tile({ href, hue, title, mark, figure, sub, label }: { href: string; hue: Hue; title: string; mark?: React.ReactNode; figure?: React.ReactNode; sub?: React.ReactNode; /** read by a screen reader in place of the tile's text, when the text alone is unclear */ label?: string }) {
  return (
    // its colours as variables, not inline paint: .tile (globals.css) wears the hue's room on paper and a dark panel tinted with it at night
    <Link href={href} aria-label={label} className="tile hoverable relative overflow-hidden grid gap-2.5 content-between min-h-[172px] rounded-[20px] p-[18px] min-w-0"
      style={{ "--tile-room": hue.room, "--tile-solid": hue.solid, "--tile-deep": hue.deep } as React.CSSProperties}>
      <span className="relative z-[1] flex justify-between items-start gap-2.5 min-w-0">
        <span className="text-[15px] font-bold tracking-[-0.02em] leading-[1.22] line-clamp-2 [overflow-wrap:anywhere]">{title}</span>{mark}
      </span>
      <span className="grid gap-[3px] relative z-[1]">{figure}{sub && <span className="text-[11.5px] leading-[1.35]">{sub}</span>}</span>
      <span aria-hidden className="absolute -right-[26px] -bottom-[26px] w-[92px] h-[92px] rounded-[28px] opacity-10" style={{ background: hue.solid }} />
    </Link>
  );
}

/** A tile's clock: the bar of time used, then the days left (or over) large, as the prototype draws a held job. */
export function TileClock({ from, to, hue }: { from?: string | Date | null; to: string | Date; hue: string }) {
  return <span className="grid gap-[7px]"><Deplete from={from} to={to} hue={hue} /><span className="text-[20px] font-[800] font-display tracking-[-0.02em] leading-none"><TimeLeft to={to} fallback="due" /></span></span>;
}

/** Time left in days while there are days; the ticking clock only in the last two, where seconds matter. */
function TimeLeft({ to, fallback }: { to: string | Date; fallback: string }) {
  // eslint-disable-next-line react-hooks/purity -- a snapshot of the moment the page was rendered, like the bar above it
  const ms = new Date(to).getTime() - Date.now();
  const days = Math.floor(Math.abs(ms) / 86400_000);
  if (Number.isNaN(ms)) return <span>{fallback}</span>;
  if (ms < 0 && days >= 1) return <span className="font-semibold" style={{ color: "var(--color-disputed-deep)" }}>{days} {days === 1 ? "day" : "days"} over</span>;
  if (ms > 0 && days >= 2) return <span className="whitespace-nowrap">{days} days left</span>;
  return <Clock to={to} fallback={fallback} />;
}

/** A band: a titled group of cards on the page, with its count and one line of what it is. `level`: its heading, h2 under a page's
 *  h1 by default; a band inside an h2 section says 3 (25 X-6: every band was an h3 straight under the h1). */
export function Band({ title, count, sub, children, hue, id, right, level = 2, stacked = false, icon }: { title: string; count?: number; sub?: React.ReactNode; children: React.ReactNode; hue?: string; id?: string; right?: React.ReactNode; level?: 2 | 3 | 4; /** the night-theme header (hamilton/uiexperiment): no left rule; the title with a count circle beside it, the line under it, then the cards */ stacked?: boolean; /** a mark before the title in the stacked header (the Overdue warning sign) */ icon?: React.ReactNode }) {
  const Tag = `h${level}` as "h2" | "h3" | "h4";
  if (stacked) return (
    <section id={id} className="grid gap-3.5">
      {/* title and its count circle on one row; the line under it — a column, no rule down the left */}
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon}
            <Tag className="font-display font-[800] text-[18px] tracking-[-0.03em]">{title}</Tag>
            {count !== undefined && <span aria-hidden className="inline-grid place-items-center min-w-[26px] h-[26px] px-2 rounded-full font-mono text-[12.5px] font-bold" style={{ background: `color-mix(in srgb, ${hue ?? "var(--color-brand)"} 20%, var(--color-surface))`, color: `color-mix(in srgb, ${hue ?? "var(--color-brand)"} 50%, var(--room-ink, var(--color-ink)))` }}>{count}</span>}
          </div>
          {right}
        </div>
        {sub && <p className="text-[12.5px] max-w-[72ch]" style={{ color: "var(--room-ink-2, var(--color-ink-2))" }}>{sub}</p>}
      </div>
      {children}
    </section>
  );
  return (
    <section id={id} className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3 flex-wrap pl-3" style={{ boxShadow: `inset 3px 0 0 ${hue ?? "var(--color-brand)"}` }}>
        <div className="flex items-baseline gap-2 flex-wrap"><Tag className="font-display font-[800] text-[18px] tracking-[-0.03em]">{title}</Tag>{count !== undefined && <span className="font-mono text-[12px] text-ink-3">{count}</span>}{sub && <span className="text-[12.5px] text-ink-2">{sub}</span>}</div>
        {right}
      </div>
      {children}
    </section>
  );
}

/** How a job travels: the five rooms in a strip, each with how many are in it now (legacy/src/app/page.tsx .loop): a square numeral,
 *  an arrow to the next room (turned down when the strip stacks), each card rising in after the one before and lifting under the pointer. */
export function Journey({ counts, hrefFor }: { counts: Partial<Record<string, number>>; hrefFor?: (state: string) => string }) {
  return (
    <ol className="loop grid gap-3" style={{ gridTemplateColumns: `repeat(${JOURNEY.length}, minmax(0, 1fr))` }}>
      {JOURNEY.map((j, i) => { const h = stateHue(j.state); const inner = (
        <div className="tile hoverable rounded-[20px] p-[18px] grid gap-2.5 content-start min-h-[156px] h-full" style={{ "--tile-room": h.room, "--tile-solid": h.solid, "--tile-deep": h.deep } as React.CSSProperties}>
          <span className="flex items-center justify-between">
            <span className="w-[26px] h-[26px] rounded-[8px] grid place-items-center text-[11.5px] font-bold" style={{ background: h.solid, color: inkOn(h.solid) }}>{i + 1}</span>
            {i < JOURNEY.length - 1 && <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden className="loop-arrow opacity-40"><path d="M1 6h15M11.5 1.5L16.5 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          </span>
          <span className="text-[17.5px] font-bold tracking-[-0.022em]">{h.label}</span>
          <span className="text-[13px] leading-[1.4]">{j.who}</span>
          <span className="mt-auto flex items-baseline gap-1.5"><span className="text-[20px] font-bold"><Count value={counts[j.state] ?? 0} /></span><span className="text-[11.5px]">now</span></span>
        </div>);
        return <li key={j.state} className="arrive grid" style={{ "--delay": `${i * 70}ms` } as React.CSSProperties}>{hrefFor ? <Link href={hrefFor(j.state)} className="grid">{inner}</Link> : inner}</li>; })}
    </ol>
  );
}

/** What the record cannot say, said plainly instead of drawn empty. */
export function Empty({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return <div className={clsx("rounded-[20px] bg-sunk p-5 grid gap-1", className)}><div className="font-semibold text-[14px]">{title}</div>{children && <div className="text-[13px] text-ink-2">{children}</div>}</div>;
}
