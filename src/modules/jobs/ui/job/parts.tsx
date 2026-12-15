// The pieces of a job page in the prototype's visual language (legacy/src/app/brick/[code]/page.tsx): what is left before it pays,
// the five steps with dates and who, the two ticks, the parties with their standing, a job row, the project roll. Server-safe; no data reads.
import Link from "next/link";
import { clsx } from "clsx";
import { Label, Money, StateMark, FieldMark, stateHue } from "@/ui/proto";
import { RELEASE_CONFIRM_WITHIN, fmt, settledNote } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { Faced } from "@/ui/FaceName";
import { possessive } from "@/ui/labels";
import { CompanyMark } from "@/ui/CompanyMark";
import { Icon, type IconName } from "@/ui/icons";
import { RoadDraw } from "./RoadDraw";
import "./rail.css";

/** A card on the page: 20px corners, white on the paper, no shadow. */
export function Card({ children, className, id, tone = "surface", tabIndex }: { children: React.ReactNode; className?: string; id?: string; tone?: "surface" | "sunk" | "soft"; /** -1 on a card a link on the page jumps to (25 X-10) */ tabIndex?: number }) {
  return <div id={id} tabIndex={tabIndex} className={clsx("jcard rounded-[20px] p-5 min-w-0", tone === "surface" ? "bg-surface" : tone === "sunk" ? "bg-sunk" : "bg-brand-soft", className)}>{children}</div>;
}

/** A section of the left column: a heading with its claim, then its cards. */
export function Section({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} className={clsx("grid gap-3.5 min-w-0 scroll-mt-24", className)}>{children}</section>;
}

/** The rows a reader needs at the door: every criterion, the ticks, the release; how many are still open.
 *  `stack` keeps who it waits on under the label at every width: the list sits inside the door's narrow decision panel. */
export function WhatIsLeft({ rows, end, stack }: { rows: { key: string; label: React.ReactNode; done: boolean; who?: string; /** said instead of "waits on …" when nobody can be named yet */ say?: string }[]; end: string; stack?: boolean }) {
  const left = rows.filter((r) => !r.done).length;
  return (
    <div className="grid gap-2.5">
      <p className="text-[13.5px]" style={{ color: "var(--room-ink-2)" }}><b className="font-display font-[800] text-[15px]" style={{ color: "var(--room-ink)" }}>{left}</b> {left === 1 ? "thing" : "things"} left before {end}</p>
      <ol className="grid gap-1.5">
        {rows.map((r) => (
          // on a phone who it waits on sits under the label rather than squeezing it into a column (26 V-10)
          <li key={r.key} className={clsx("grid gap-x-2.5 gap-y-0.5 items-baseline text-[13px] leading-[1.45]", stack ? "grid-cols-[14px_minmax(0,1fr)]" : "grid-cols-[14px_minmax(0,1fr)] sm:grid-cols-[14px_minmax(0,1fr)_auto]")}>
            <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={r.done ? { background: "var(--room-ink)" } : { boxShadow: "inset 0 0 0 1.5px var(--room-ink-2)" }} />
            <span className={clsx("min-w-0", r.done && "line-through")} style={{ color: r.done ? "var(--room-ink-3)" : "var(--room-ink)" }}>{r.label}</span>
            <span className={clsx("col-start-2 text-[12px]", !stack && "sm:col-start-auto sm:text-right")} style={{ color: "var(--room-ink-3)" }}>{r.done ? "done" : r.who ? `waits on ${r.who}` : r.say ?? ""}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export type Step = { label: string; at: string | null; who?: React.ReactNode; note: string; done: boolean; state: string; tick?: boolean };

/** What happened, and when: one row per step, the mark in the state's hue when it happened, dashed when it has not. */
export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid">
      {steps.map((t, i) => {
        const h = stateHue(t.state);
        return (
          <li key={t.label} className="grid grid-cols-[30px_minmax(0,1fr)] gap-3.5">
            <div className="grid justify-items-center" style={{ gridTemplateRows: "auto 1fr" }}>
              <span aria-hidden className="w-[22px] h-[22px] rounded-full mt-0.5 grid place-items-center" style={t.done ? { background: t.tick ? "var(--color-verified)" : h.solid } : { background: "var(--color-sunk)", boxShadow: "inset 0 0 0 2px var(--color-ink-4)" }}>
                {t.done && t.tick && <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.6 6.2l2.3 2.3 4.5-5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
              {i < steps.length - 1 && <span aria-hidden className="w-[2px] min-h-6" style={{ background: t.done ? h.solid : "var(--color-line)" }} />}
            </div>
            <div className={clsx("grid gap-1 pb-5 min-w-0", !t.done && "text-ink-3")}>
              <div className="flex gap-3 items-baseline flex-wrap">
                <span className="text-[15px] font-bold tracking-[-0.02em]">{t.label}</span>
                <span className="text-[13px] text-ink-3">{t.done ? t.at : "not yet"}</span>
              </div>
              {t.done && t.who && <span className="text-[13px] font-semibold text-ink">{t.who}</span>}
              <span className="text-[13px] text-ink-3 leading-[1.45] max-w-[62ch]">{t.note}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** The same road drawn across (the job page, 2026-11-09): a dot per step joined by lines, the lines filling as the road is walked.
 *  A done step is filled in its state's colour (a tick for a confirmation), the step being waited on rings and pulses, a later one is
 *  hollow. Each step rises in turn and each line fills after it (globals.css · .tl-*); reduced motion draws it still. On a narrow
 *  screen the row scrolls sideways rather than squeezing its words. */
export function TimelineH({ steps, label }: { steps: Step[]; label: string }) {
  const next = steps.findIndex((s) => !s.done);
  return (
    <ol className="tl grid grid-flow-col auto-cols-[minmax(148px,1fr)] overflow-x-auto noscroll -mx-1 px-1 pb-1" aria-label={label}>
      {steps.map((t, i) => {
        const h = stateHue(t.state); const isNext = i === next; const after = steps[i + 1];
        return (
          <li key={t.label} className="tl-step grid gap-2.5 content-start pr-3 min-w-0" style={{ "--i": i } as React.CSSProperties} aria-current={isNext ? "step" : undefined}>
            <div className="flex items-center gap-2">
              <span aria-hidden className={clsx("tl-dot relative w-[26px] h-[26px] rounded-full grid place-items-center shrink-0", isNext && "tl-now")} style={t.done ? { background: t.tick ? "var(--color-verified)" : h.solid } : isNext ? { background: "var(--color-surface)", boxShadow: `inset 0 0 0 2.5px ${h.solid}`, "--tl-ring": h.solid } as React.CSSProperties : { background: "var(--color-sunk)", boxShadow: "inset 0 0 0 2px var(--color-ink-4)" }}>
                {t.done && <svg width="13" height="13" viewBox="0 0 12 12"><path d="M2.6 6.2l2.3 2.3 4.5-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                {isNext && <span className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: h.solid }} />}
              </span>
              {after && <span aria-hidden className="flex-1 h-[3px] rounded-full overflow-hidden bg-line"><span className={clsx("tl-fill block h-full rounded-full", !(t.done && after.done) && (t.done ? "w-1/2" : "w-0"))} style={{ background: h.solid }} /></span>}
            </div>
            <div className={clsx("grid gap-0.5 min-w-0", !t.done && !isNext && "text-ink-2")}>
              <span className="text-[14.5px] font-bold tracking-[-0.02em]">{t.label}</span>
              <span className="text-[12px] font-semibold" style={{ color: t.done ? "var(--color-ink-2)" : isNext ? h.solid : "var(--color-ink-3)" }}>{t.done ? t.at ?? "done" : isNext ? "next" : "not yet"}</span>
              {t.done && t.who && <span className="text-[12.5px] font-semibold truncate">{t.who}</span>}
              <span className="text-[12px] text-ink-3 leading-[1.4]">{t.note}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A company's square mark: its initials, in the quiet well. */
export function Mark({ name, size = 24 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return <span aria-hidden className="grid place-items-center rounded-[7px] bg-sunk font-bold text-ink-2 shrink-0" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}>{initials}</span>;
}

/** One side of the job: who, their score as their record shows it to this reader, and the confirmed jobs behind it. */
/** A person's initials in a circle of their own colour (a name hashed to a hue, as a company's identity square is): people carry no photo. */
export function PersonDot({ name, size = 22 }: { name: string; size?: number }) {
  const h = [...name].reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 360, 7);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return <span aria-hidden className="grid place-items-center rounded-full font-bold ring-2 ring-surface" style={{ width: size, height: size, fontSize: Math.round(size * 0.42), background: `hsl(${h} 58% 86%)`, color: `hsl(${h} 52% 28%)` }}>{initials}</span>;
}

/** One side of a job (2026-11-25: "with the company and user avatars with their names"): the company's logo with, on its corner, the person
 *  who posted or took it (named only to the job's two parties and operators: partiesOf), the company's name and its earned face, the person
 *  and the jobs both sides ticked, and its score at the right as its record shows it to this viewer. */
export function Party({ label, name, handle, score, confirmed, face, logo, person }: { label: string; name: string; handle: string; score: number | null; confirmed: number; face?: string | null;
  /** companies.logo_file_id */ logo?: string | null; /** who posted or took it, when this viewer may read it */ person?: string | null }) {
  return (
    <div className="grid gap-2 min-w-0">
      <span className="text-[13px] font-medium text-ink-3">{label}</span>
      <div className="flex items-center gap-3 min-w-0">
        <Link href={`/record/${handle}`} className="relative shrink-0" aria-label={`${name}, their record`}>
          <CompanyMark handle={handle} logo={logo} size={44} />
          {person && <span className="absolute -bottom-1.5 -right-1.5"><PersonDot name={person} /></span>}
        </Link>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <Link href={`/record/${handle}`} className="text-[15px] font-semibold leading-tight truncate hover:underline"><Faced face={face}>{name}</Faced></Link>
          <span className="text-[12.5px] text-ink-2 truncate" title="Jobs both sides ticked, on either side">{person && <><span className="text-ink">{person}</span> · </>}{confirmed} {confirmed === 1 ? "job" : "jobs"} completed</span>
        </div>
        {score !== null
          ? <span className="grid justify-items-end shrink-0" title="Their Trust Score, as their record shows it to you"><b className="font-display font-[800] text-[20px] leading-none tracking-[-0.02em] tabular-nums">{score}</b><span className="text-[10.5px] text-ink-3 mt-1">score</span></span>
          : <span className="shrink-0 text-[11.5px] text-ink-3" title="Their record does not show you their score">no score shown</span>}
      </div>
    </div>
  );
}

type RowJob = { code: string; title: string; state: string; price: bigint; currency: string; field_id: string; hue_solid: string; hue_room: string; hue_deep: string; holder_name: string | null };

/** A job in a list: the field's rule at the left, the state, the price. */
export function JobRow({ j }: { j: RowJob }) {
  return (
    <div className="rounded-[20px] bg-surface px-4 py-3.5 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 items-center" style={{ boxShadow: `inset 4px 0 0 ${j.hue_solid}` }}>
      <FieldMark id={j.field_id} hue={{ solid: j.hue_solid, room: j.hue_room, deep: j.hue_deep }} size={28} />
      <div className="min-w-0 grid gap-0.5">
        <Link href={`/jobs/${j.code}`} className="text-[13.5px] font-semibold truncate hover:underline">{j.title}</Link>
        <span className="text-[11.5px] text-ink-3"><span className="font-mono whitespace-nowrap">{j.code}</span>{j.holder_name && <> · {j.holder_name}</>}</span>
      </div>
      <div className="flex items-center gap-2.5 flex-wrap justify-end"><StateMark state={j.state} size="sm" /><Money minor={j.price} currency={j.currency} size={14} /></div>
    </div>
  );
}

/** The project as a dark card: one segment per job in order, this one outlined. */
export function ProjectRoll({ code, title, jobs, at, total, done }: { code: string; title: string; jobs: { code: string; state: string; here: boolean }[]; at: number; total: number; done: number }) {
  return (
    <Link href={`/projects/${code}`} className="relative overflow-hidden grid gap-3 rounded-[20px] bg-brand-deep text-oink px-6 py-5 hover:bg-brand-deep2">
      <span className="flex items-center gap-2.5 flex-wrap"><span className="font-mono text-[11.5px] text-oink-2 whitespace-nowrap">{code}</span><span className="text-[17px] font-semibold tracking-[-0.02em]">{title}</span></span>
      <span className="flex gap-[3px]">
        {jobs.map((x) => <span key={x.code} title={x.code} className="flex-1 h-2 rounded-[2px]" style={{ outline: x.here ? "2px solid var(--color-oink)" : undefined, outlineOffset: 1, background: ["confirmed", "paid"].includes(x.state) ? "var(--color-verified)" : ["accepted", "delivered"].includes(x.state) ? "var(--color-brand)" : "var(--color-oink-3)" }} />)}
      </span>
      <span className="text-[13px] text-oink-2">Job {at} of {total} · {done} of them closed →</span>
    </Link>
  );
}

/** Where the held money sits, true to the rail that carries it (design/08: custody is the rail's; the ledger mirrors it). */
export function custodySentence(rail: string | null, currency: string, card = false): string {
  if (rail === "stripe") return "Paid by card, the held money sits with the payment provider, not in a Pantara account. Pantara's ledger mirrors it, and the release or the refund is asked of the provider.";
  if (rail === "manual") return "Paid by bank transfer, the money sits with Pantara until it is released or returned. An operator confirms each transfer and records its reference.";
  if (rail === "usdc") return "Paid in USDC to Pantara's treasury address. An operator confirms each transfer by its hash and records the release or the return the same way. No smart contract holds it.";
  return currency === "USDC"
    ? "Nothing is held yet. Funded in USDC, it goes to Pantara's treasury address and an operator confirms it by its hash. No smart contract holds it."
    : card ? "Nothing is held yet. Funded by card, it sits with the payment provider; by bank transfer, with Pantara, until it is released or returned." : "Nothing is held yet. Funded by bank transfer, it sits with Pantara until it is released or returned.";
}

/** The same, for a reader who is neither side: which rail carries it is theirs to know, so the sentence covers both. */
export function custodyGeneral(currency: string, card = false): string {
  return currency === "USDC"
    ? "Held USDC sits at Pantara's treasury address until an operator releases or returns it, recording each transfer by its hash. No smart contract holds it."
    : card ? "Held money sits with the payment provider when paid by card, or with Pantara when paid by bank transfer, until it is released or returned." : "Held money sits with Pantara, paid in by bank transfer, until it is released or returned.";
}

export type RoadHold = { state: string; amount: bigint; currency: string; rail_ref: string | null; payer_sent_at?: Date | string | null; rail_release_ref: string | null; payee_minor: string | number | bigint | null; fee_minor?: string | number | bigint | null;
  /** read when the row carries them (holdForJob does): the rail it is paid on, and when it was held and released */
  rail?: string | null; held_at?: Date | string | null; released_at?: Date | string | null; /** waits for the payee's Stripe account */ needs_account?: boolean | null; /** what Stripe said when it would not send it */ rail_says?: string | null;
  charged_back?: boolean | null; /** the job's state: a split on a withdrawn job is a cancellation */ job_state?: string | null; /** the payer's card share already went back */ payer_paid_back?: boolean | null } | null;

/** The Money tile of the job at a glance: where the hold is in a word and a line, said as the money road says it. */
export function moneyTile(h: NonNullable<RoadHold>, o: { holder: string; poster: string; holderIsMe: boolean; posterIsMe: boolean; /** paid on top of the hold (Checklist 14): still held, and sent to the worker */ onTop?: { held: bigint; sent: bigint } }): { v: string; sub: string } {
  const t = moneyTileOf(h, o), top = o.onTop, cash = (m: bigint) => fmt(m, h.currency);
  if (!top) return t;
  if ((h.state === "held" || h.state === "frozen") && top.held > 0n) return { v: `${cash(h.amount + top.held)} ${h.state}`, sub: `${cash(top.held)} of it paid on top · ${t.sub}` };
  if (top.sent > 0n) return { ...t, sub: `${t.sub}; ${cash(top.sent)} paid on top, sent to ${o.holderIsMe ? "you" : o.holder}` };
  return t;
}
function moneyTileOf(h: NonNullable<RoadHold>, o: { holder: string; poster: string; holderIsMe: boolean; posterIsMe: boolean }): { v: string; sub: string } {
  const cash = (m: bigint) => fmt(m, h.currency);
  const card = h.rail === "stripe", sent = !!h.rail_release_ref;
  const payee = BigInt(h.payee_minor ?? 0), fee = BigInt(h.fee_minor ?? 0), back = h.amount - payee - fee, note = settledNote(h.rail_says);
  const sends = h.needs_account ? (o.holderIsMe ? "set up Stripe under Money → Payouts to receive it" : `waits for ${o.holder} to set up Stripe`) : card && !h.rail_says ? "Stripe is sending it" : note ? `${note.replace(/^The card/, "the card")}; an operator confirms it` : "an operator confirms it";
  // where a released hold went: the escrow's wallet, the holder's own Stripe account (a transfer), else their Pantara balance
  const paidTo = h.rail_ref?.startsWith("escrow:") ? h.rail_ref : h.rail_release_ref ?? "";
  if (h.charged_back) return { v: "Charged back", sub: `The payer's bank took ${cash(h.amount)} back` }; // QA 2026-12-12 #37
  if (h.state === "split" && h.job_state === "withdrawn" && payee > 0n) // the poster cancelled alone: price back, half the fee to the worker (QA 2026-12-12 #44)
    return { v: `Cancelled by ${o.posterIsMe ? "you" : o.poster}`, sub: `${cash(back)} ${!card || sent || h.payer_paid_back ? "back" : "going back"} to ${card ? "the card that paid" : o.posterIsMe ? "your balance" : o.poster}; ${cash(payee)} to ${o.holderIsMe ? "you" : o.holder}${sent ? "" : ` (${sends})`}; Pantara's ${cash(fee)} fee kept` };
  switch (h.state) {
    case "pending": return { v: "Not funded yet", sub: h.rail_ref && !card ? `${cash(h.amount)} · Ref ${h.rail_ref}` : `${cash(h.amount)} to pay in` };
    case "held": return { v: `${cash(h.amount)} held`, sub: h.rail_ref && !card ? `Ref ${h.rail_ref}` : "Releases on both ticks" };
    case "frozen": return { v: `${cash(h.amount)} frozen`, sub: "Until an operator decides" };
    case "released": return sent ? { v: "Released", sub: `${cash(h.payee_minor != null ? payee : h.amount)} ${/^(escrow:|tr_)/.test(paidTo) ? "to" : "in"} ${o.holderIsMe ? "your" : possessive(o.holder)} ${paidTo.startsWith("escrow:") ? "wallet" : paidTo.startsWith("tr_") ? "Stripe account" : "Pantara balance"}` }
      : { v: "Release pending", sub: `${cash(h.payee_minor != null ? payee : h.amount)} to ${o.holder}; ${sends}` };
    case "split": return h.payee_minor != null && payee === 0n && fee > 0n // cancelled together: only the price went back, the fee was kept (QA 2026-12-12 #36)
      ? { v: sent ? "Returned, fee kept" : "Being returned", sub: `${cash(back)} back to ${o.posterIsMe ? "you" : o.poster}; Pantara's ${cash(fee)} fee kept` }
      : { v: sent ? "Split" : "Split, release pending", sub: `${cash(payee)} to ${o.holder}, ${cash(back)} back to ${card ? "the card that paid" : o.poster}${sent ? "" : `; ${sends}`}` };
    case "refunded": return sent ? { v: "Returned", sub: `${cash(h.amount)} back to the poster` } : card && !h.rail_says ? { v: "Refund on its way", sub: "Stripe is returning it to the card that paid" } : { v: "Refund owed", sub: "An operator sends it back; both sides are told" };
    case "cancelled": return { v: "Nothing held", sub: "The hold was cancelled before it was paid in" };
    default: return { v: h.state, sub: "" };
  }
}

/** A stop's colours from the state tokens: the solid, its room and its deep ink, re-inked by the night theme. */
type Tone = "open" | "held" | "delivered" | "verified" | "disputed";
const solid = (t: Tone) => `var(--color-${t})`;
const toneVars = (t: Tone) => ({ "--ts": solid(t), "--tr": `var(--color-${t}-room)`, "--td": `var(--color-${t}-deep)` });
/** A short fact said in words (the 2026-12-07 chips): quiet for a wait, red for a dispute or a risk, green for what is done. */
type ChipTone = "wait" | "late" | "done";
const CHIP = "inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
const CHIP_TONE: Record<ChipTone, string> = { wait: "bg-sunk text-ink-2", late: "bg-disputed-room text-disputed-deep", done: "bg-verified-room text-verified-deep" };
/** The rail in a word, and where held money on it sits (custodySentence, said short). */
const RAIL_WORD: Record<string, readonly [string, string]> = { stripe: ["Card", "with the provider"], manual: ["Bank transfer", "with Pantara"], usdc: ["USDC", "Pantara treasury"] };

function RoadPlain({ title, chip }: { title: string; chip?: string }) {
  return (
    <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
      <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em]">{title}</span>
      {chip && <span className={clsx(CHIP, CHIP_TONE.wait)}>{chip}</span>}
    </div>
  );
}

/** Where the money is (the price card, redrawn 2026-12-08 for the client: proper icons, the road edge to edge, no coin, no sentences): the
 *  state in a word over the amount and whose move it is, then five stops from the price agreed to the money landing, each a circle with its
 *  icon, its name and the amount or date it has. Stops reached are filled, the one the money is on is ringed and breathes, the rest are
 *  quiet; the line fills up to it and draws in when the card reaches the screen (RoadDraw). Under it the facts as chips: the reference, the
 *  ticks, the payee's share and the fee, the rail. A refund, a split and a dispute change the stops' own names and icons. Read from the hold
 *  row alone; the operator steps (confirm a transfer, send a release) are named because nothing moves without them. */
export function MoneyRoad({ hold, holds, jobState, poster, holder, invoice, ticks, tz }: { hold: RoadHold; holds: boolean; jobState: string; poster: string; holder: string; invoice: string | null; ticks: { poster: boolean; holder: boolean };
  /** the reader's date settings, for the dates on the stops */ tz?: Fmt | string }) {
  if (!holds) return <RoadPlain title="Paid outside Pantara" />;
  const s = hold?.state ?? null;
  // a hold cancelled before it was paid in never held anything: the five stops would all read done (walkthrough 2026-10-23 J16)
  if (s === "cancelled") return <RoadPlain title="Nothing paid in" chip="Hold cancelled" />;
  // a split with nothing to the payee (both cancelled) went back whole: the payee received nothing (QA 2026-12-11)
  const sent = !!hold?.rail_release_ref, split = s === "split", back = s === "refunded" || (split && hold?.payee_minor != null && BigInt(hold.payee_minor) === 0n), frozen = s === "frozen";
  const alone = split && !back && hold?.job_state === "withdrawn"; // the poster cancelled alone: a cancellation, not a decided split (QA 2026-12-12 #44)
  const note = settledNote(hold?.rail_says);
  // index of the stop the money is on: 0 promised, 1 paid in, 2 held, 3 released, 4 reached (5 = all done)
  const at = !hold ? 0 : s === "pending" ? 1 : s === "held" || frozen ? 2 : (s === "released" || split || back) && !sent ? 3 : 5;
  const cur = Math.min(at, 4);
  const day = (d: Date | string | null | undefined) => (d ? fmtDate(d, tz) : null);
  const cash = (m: bigint) => fmt(m, hold?.currency ?? "GBP");
  const payee = hold?.payee_minor != null ? BigInt(hold.payee_minor) : null;
  const fee = hold?.fee_minor != null ? BigInt(hold.fee_minor) : 0n;
  const byTicks = ticks.poster && ticks.holder;
  const tickN = Number(ticks.poster) + Number(ticks.holder);

  // whose move it is; once delivered the release waits on whichever tick is missing, a single tick never releases it
  const waits = at === 0 || at === 5 ? null
    : at === 1 ? (hold?.payer_sent_at ? "an operator" : poster)
    : at === 2 ? (frozen ? "an operator" : jobState !== "delivered" ? holder : ticks.poster && !ticks.holder ? holder : ticks.holder && !ticks.poster ? poster : "both sides")
    : hold?.needs_account ? holder : hold?.rail === "stripe" && !hold.rail_says ? "Stripe" : "an operator"; // the payee's own account is ready: Stripe sends it (live QA 2026-12-11)

  const head: { say: string; tone: Tone } = !hold ? { say: jobState === "open" ? "Not taken yet" : "No hold yet", tone: "open" }
    : s === "pending" ? { say: hold.payer_sent_at ? "Said to be sent" : "To pay in", tone: "delivered" }
    : frozen ? { say: "Frozen", tone: "disputed" }
    : s === "held" ? { say: "Held", tone: "held" }
    : hold.charged_back ? { say: "Charged back", tone: "disputed" }
    : back ? { say: sent ? (split ? "Returned, fee kept" : "Returned") : hold.rail === "stripe" && !hold.rail_says ? "Refund on its way" : "Refund owed", tone: "open" }
    : alone ? { say: `Cancelled by ${poster}`, tone: "open" }
    : sent ? { say: "Released", tone: "verified" }
    : { say: split ? "Split, release pending" : "Release pending", tone: "open" };

  const stops: { name: string; icon: IconName; meta: string | null; now: Tone; done: Tone }[] = [
    { name: "Promised", icon: "tag", meta: hold ? cash(hold.amount) : null, now: "open", done: "verified" },
    { name: "Paid in", icon: "pay-in", now: "delivered", done: "verified",
      // three moments before it arrives: no details yet, details out and nothing said, said to be sent (0055)
      meta: at > 1 ? day(hold?.held_at) : hold?.payer_sent_at ? `Sent ${day(hold.payer_sent_at)}` : hold?.rail_ref ? "Reference out" : hold ? "Not sent" : null },
    { name: frozen ? "Frozen" : "Held", icon: frozen ? "freeze" : "lock", now: frozen ? "disputed" : "held", done: "verified",
      meta: frozen ? "Disputed" : back ? null : alone ? "Cancelled" : at > 2 && !(s === "released" && byTicks) ? "Decided" : `${tickN} of 2 ticks` },
    { name: back ? "Refunded" : alone ? "Cancelled" : split ? "Split" : "Released", icon: back || alone ? "refund" : split ? "split" : "unlock", now: "open", done: back ? "open" : "verified",
      meta: day(hold?.released_at) ?? (at === 3 ? "Pending" : null) },
    { name: back || alone ? "Returned" : at === 5 && !invoice ? "Received" : "Invoiced", icon: back || alone ? "wallet" : "receipt", now: "open", done: back ? "open" : "verified",
      meta: at === 5 ? (back || alone ? poster : invoice ?? holder) : null },
  ];
  // the line's colour from one stop to the next: the road walked, running into the colour of the stop the money is on
  const ink = (i: number) => solid(i < at ? stops[i]!.done : stops[i]!.now);
  const fill = (i: number) => ({ "--i": i, "--a": ink(i), "--b": ink(i + 1) }) as React.CSSProperties;

  const facts: { say: string; tone: ChipTone }[] = [];
  if (hold && s === "pending") {
    if (hold.rail_ref && hold.rail !== "stripe") facts.push({ say: `Ref ${hold.rail_ref}`, tone: "wait" });
    facts.push({ say: "At the holder's risk", tone: "late" }); // until it arrives the holder works unfunded
  }
  if (s === "held") {
    if (jobState !== "delivered") facts.push({ say: "Releases on both ticks", tone: "wait" });
    else {
      if (ticks.holder) facts.push({ say: `${holder} ticked`, tone: "done" });
      if (ticks.poster) facts.push({ say: `${poster} ticked`, tone: "done" });
    }
  }
  if (frozen) facts.push({ say: "Disputed", tone: "late" });
  if (hold && alone && payee !== null) {
    const card = hold.rail === "stripe";
    facts.push({ say: `Back to ${card ? "the card that paid" : poster} · ${cash(hold.amount - payee - fee)}`, tone: !card || sent || hold.payer_paid_back ? "done" : "wait" });
    facts.push({ say: `Half the fee to ${holder} · ${cash(payee)}`, tone: sent ? "done" : "wait" });
    facts.push({ say: `Fee kept ${cash(fee)}`, tone: "wait" });
    if (!sent && note) facts.push({ say: note, tone: "wait" });
    if (!sent) facts.push(hold.needs_account ? { say: `Waits for ${holder} to set up Stripe`, tone: "wait" } : card && !hold.rail_says ? { say: "Stripe sends it in a minute or two", tone: "wait" } : { say: RELEASE_CONFIRM_WITHIN.charAt(0).toUpperCase() + RELEASE_CONFIRM_WITHIN.slice(1), tone: "wait" });
  }
  if (hold && at >= 3 && !back && !alone) {
    if (payee !== null) facts.push({ say: `To ${holder} · ${cash(payee)}`, tone: sent ? "done" : "wait" });
    if (payee !== null && fee > 0n) facts.push({ say: `Fee ${cash(fee)}`, tone: "wait" });
    if (split && payee !== null) facts.push({ say: `Share ${cash(payee + fee)} of ${cash(hold.amount)}`, tone: "wait" });
    if (!split) facts.push({ say: byTicks ? "On both ticks" : "Operator decision", tone: "wait" });
    if (!sent && note) facts.push({ say: note, tone: "wait" });
    if (!sent) facts.push(hold.needs_account ? { say: `Waits for ${holder} to set up Stripe`, tone: "wait" } : hold.rail === "stripe" && !hold.rail_says ? { say: "Stripe sends it in a minute or two", tone: "wait" } : { say: RELEASE_CONFIRM_WITHIN.charAt(0).toUpperCase() + RELEASE_CONFIRM_WITHIN.slice(1), tone: "wait" });
  }
  if (hold && back) {
    facts.push({ say: `Back to ${poster}`, tone: sent ? "done" : "wait" });
    if (split && fee > 0n) facts.push({ say: `Fee kept ${cash(fee)}`, tone: "wait" });
    if (hold.rail_release_ref) facts.push({ say: `Ref ${hold.rail_release_ref}`, tone: "wait" });
  }
  const rail = hold?.rail ? RAIL_WORD[hold.rail] : undefined;
  if (rail && s !== "pending") facts.push({ say: s === "held" || frozen ? `${rail[0]} · ${rail[1]}` : rail[0], tone: "wait" });

  return (
    <div className="grid gap-6 min-w-0" data-hold={s ?? "none"}>
      <div className="flex items-end justify-between gap-x-4 gap-y-2.5 flex-wrap min-w-0">
        {hold
          ? <div className="grid gap-1.5 min-w-0">
              <span className="text-[12.5px] font-semibold" style={{ color: `var(--color-${head.tone}-deep)` }}>{head.say}</span>
              <Money minor={back && split ? hold.amount - fee : alone ? hold.amount - (payee ?? 0n) - fee : hold.amount} currency={hold.currency} size={30} weight={800} exact className="font-display leading-none" />
            </div>
          : <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em]">{head.say}</span>}
        {waits && <span className={clsx(CHIP, "bg-brand-soft text-brand-ink")}>{`Waits on ${waits}`}</span>}
      </div>
      <RoadDraw label="Where the money is" track={
        <span aria-hidden className="mrd-track">{[0, 1, 2, 3].filter((i) => i + 1 <= cur).map((i) => <span key={i} className="mrd-fill" data-first={i === 0 || undefined} style={fill(i)} />)}</span>
      }>
        {stops.map((st, i) => {
          const done = i < at, now = i === at;
          return (
            <li key={i} className="mrd-stop" data-s={done ? "done" : now ? "now" : "todo"} aria-current={now ? "step" : undefined}
              style={{ "--i": i, "--c": solid(st.done), ...toneVars(st.now) } as React.CSSProperties}>
              {i < 4 && <span aria-hidden className="mrd-vseg">{i + 1 <= cur && <span className="mrd-fill" style={fill(i)} />}</span>}
              <span aria-hidden className="mrd-node"><Icon name={st.icon} size={20} /></span>
              <span className="mrd-txt">
                <span className="mrd-name">{st.name}<span className="sr-only">{done ? ": done" : now ? ": now" : ": not yet"}</span></span>
                {(done || now) && st.meta && <span className="mrd-meta">{st.meta}</span>}
              </span>
            </li>
          );
        })}
      </RoadDraw>
      {facts.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 pt-4 border-t border-line min-w-0">
          {facts.map((f) => <li key={f.say} className={clsx(CHIP, CHIP_TONE[f.tone], "max-w-full")}>{f.say}</li>)}
        </ul>
      )}
    </div>
  );
}
