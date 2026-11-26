// The pieces of a job page in the prototype's visual language (legacy/src/app/brick/[code]/page.tsx): what is left before it pays,
// the five steps with dates and who, the two ticks, the parties with their standing, a job row, the project roll. Server-safe; no data reads.
import Link from "next/link";
import { clsx } from "clsx";
import { Label, Money, StateMark, FieldMark, stateHue } from "@/ui/proto";
import { RELEASE_CONFIRM_WITHIN } from "@/core/money";
import { Faced } from "@/ui/FaceName";
import { CompanyMark } from "@/ui/CompanyMark";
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

export type RoadHold = { state: string; amount: bigint; currency: string; rail_ref: string | null; payer_sent_at?: Date | string | null; rail_release_ref: string | null; payee_minor: string | number | bigint | null; fee_minor?: string | number | bigint | null } | null;

/** Where the money is: the five steps a held payment takes from the poster to the holder, the step it is on lit, and whose move it is.
 *  Read from the hold row alone; the operator steps (confirm a transfer, send a release) are named because nothing moves without them. */
export function MoneyRoad({ hold, holds, jobState, poster, holder, invoice, ticks }: { hold: RoadHold; holds: boolean; jobState: string; poster: string; holder: string; invoice: string | null; ticks: { poster: boolean; holder: boolean } }) {
  if (!holds) return <p className="text-[13px] text-ink-2">No money is held through Pantara on this job: the two sides settle it between them, and the record shows only the ticks.</p>;
  const s = hold?.state ?? null;
  // a hold cancelled before it was paid in never held anything: the five steps would all read done (walkthrough 2026-10-23 J16)
  if (s === "cancelled") return <p className="text-[13px] text-ink-2">No money was paid in: the hold was cancelled when the job ended, so nothing was held and nothing is owed back.</p>;
  const sent = !!hold?.rail_release_ref;
  const amt = hold ? <Money minor={hold.amount} currency={hold.currency} size={13} /> : null;
  // index of the step the money is on: 0 promised, 1 paid in, 2 held, 3 released, 4 reached (5 = all done)
  const at = !hold ? 0 : s === "pending" ? 1 : s === "held" || s === "frozen" ? 2 : (s === "released" || s === "split" || s === "refunded") && !sent ? 3 : 5;
  const back = s === "refunded";
  const of = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);
  // once delivered, the release waits on whichever tick is missing; a single tick never releases it
  const heldNow = jobState !== "delivered" ? { now: "Held. It moves only when both sides tick that the work is done.", who: holder }
    : ticks.poster && !ticks.holder ? { now: `Held. ${poster} ticked it done; ${of(holder)} tick releases it.`, who: holder }
    : ticks.holder && !ticks.poster ? { now: `Held. ${holder} ticked it delivered; ${of(poster)} tick releases it.`, who: poster }
    : { now: `Held. ${holder} marked it delivered; it is released when both sides tick it done.`, who: `${holder} and ${poster}` };
  const steps: { name: string; done: string; now: string; who: string }[] = [
    { name: "Promised", done: "The price was agreed before anybody took it; any change shows in the history.", now: jobState === "open" ? "Nobody has taken it yet, so nothing is asked of anyone." : "Waiting for the hold to be opened.", who: "Nobody yet" },
    { name: "Paid in", done: "The money arrived and was confirmed.",
      // three different moments: no details yet, details out and nothing said, said to be sent (0055); only the last is the operator's move
      now: hold?.payer_sent_at ? `${poster} says it is sent, quoting ${hold.rail_ref ?? "the reference"}. An operator confirms it arrived, then it is held. Until then the holder works at their own risk.`
        : hold?.rail_ref ? `${poster} has the payment reference and has not said it is sent yet. An operator confirms it arrived, then it is held. Until then the holder works at their own risk.` : `${poster} sends the money. Until it arrives the holder works at their own risk.`,
      who: hold?.payer_sent_at ? "An operator" : poster },
    { name: s === "frozen" ? "Frozen" : "Held", done: "Pantara held it until it was decided.", now: s === "frozen" ? "A dispute froze it. An operator decides: release, refund or split." : heldNow.now, who: s === "frozen" ? "An operator" : heldNow.who },
    { name: back ? "Refunded" : "Released", done: back ? "Released back to the payer." : s === "split" ? "An operator split it after a dispute." : ticks.poster && ticks.holder ? "Both ticks released it." : "An operator released it after a dispute.", now: back ? "Owed back to the payer. An operator sends it and records the reference." : `${ticks.poster && ticks.holder ? "Released by both ticks" : s === "split" ? "Split by an operator after a dispute" : "Released by an operator after a dispute"}. An operator confirms it into ${of(holder)} Pantara balance ${RELEASE_CONFIRM_WITHIN}; ${holder} then takes it out with a payout.`, who: "An operator" },
    { name: back ? "Back with the payer" : "Reached the holder", done: back ? "Returned to the payer, with its reference." : `It reached ${holder}${invoice ? `; invoice ${invoice}` : ""}.`, now: "", who: "" },
  ];
  const hueOf = (i: number) => (i === at ? (s === "frozen" ? stateHue("disputed") : stateHue(i === 1 ? "delivered" : i === 2 ? "accepted" : "open")) : i < at ? stateHue("confirmed") : null);
  const list = (
    // one step a row, its name in a column of its own: five 120px columns wrapped copy to eight lines and broke the badges' line (26 V-11)
    // the rows in the surface's own colours, cut by hairlines (2026-11-25: "just normal colouring, with proper ticks"): a done step wears a
    // green tick, the step it is on its number in the state's colour, a step to come its number, quiet
    <ol className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" aria-label="Where the money is">
      {steps.map((st, i) => {
        const done = i < at, now = i === at;
        const hue = hueOf(i);
        return (
          <li key={st.name} className="grid gap-x-4 gap-y-1 sm:grid-cols-[170px_minmax(0,1fr)] items-start bg-surface px-4 py-3.5 min-w-0" aria-current={now ? "step" : undefined}>
            <div className="flex items-center gap-2.5">
              <span aria-hidden className="grid place-items-center size-6 rounded-full text-[11px] font-bold tabular-nums shrink-0"
                style={done ? { background: "var(--color-verified)", color: "#fff" } : now && hue ? { background: hue.solid, color: "#fff" } : { background: "var(--color-sunk)", color: "var(--color-ink-3)" }}>
                {done ? <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.4 6.2l2.3 2.3L9.6 3.4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}
              </span>
              <span className={`font-semibold text-[13.5px] leading-tight ${done || now ? "text-ink" : "text-ink-3"}`}>{st.name}<span className="sr-only">{done ? ": done" : now ? ": now" : ": not yet"}</span></span>
            </div>
            <div className="grid gap-1 min-w-0">
            <p className={`text-[13px] leading-[1.45] ${done || now ? "text-ink-2" : "text-ink-3"}`}>{done ? st.done : now ? st.now : "Not yet."}</p>
            {now && st.who && <span className="text-[12.5px] font-semibold text-ink">Whose move: {st.who}</span>}
            {now && amt && i > 0 && (i === 3 && hold?.payee_minor != null && !back
              ? <span className="text-[12.5px] text-ink-2"><Money minor={BigInt(hold.payee_minor)} currency={hold.currency} size={13} exact /> to the holder, after the fee on {s === "split" ? <><Money minor={BigInt(hold.payee_minor) + BigInt(hold.fee_minor ?? 0)} currency={hold.currency} size={13} exact /> (their share of {amt})</> : amt}</span>
              : <span className="text-[12.5px] text-ink">{amt}</span>)}
            </div>
          </li>
        );
      })}
    </ol>
  );
  // the rail: the station the money is on (the last once it has all happened), and where the coin rests; a refund rests on the payer's side
  const cur = Math.min(at, 4), coinAt = back ? 0 : cur, from = back ? 2 : 0;
  return (
    <div className="vault-rail grid gap-3 min-w-0" data-hold={s ?? "none"} style={{ "--t": `${cur * 175}ms` } as React.CSSProperties}>
      <div aria-hidden className="vr-rail">
        {steps.map((st, i) => {
          const hue = hueOf(i);
          return (
            <span key={st.name} className="vr-st" data-i={i} data-s={i < at ? "done" : i === at ? "now" : "todo"} style={{ "--c": hue?.solid ?? "var(--color-ink-3)", "--i": i } as React.CSSProperties}>
              {i > 0 && <span className="vr-seg" data-on={i <= cur || undefined}>{back && i <= 2 && <svg className="vr-back" viewBox="0 0 10 10"><path d="M7 1.5L3 5l4 3.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>}
              <span className={i === 2 ? "vr-ico vr-vault" : "vr-ico"}><Station i={i} /></span>
              {i === coinAt && hold && <span className="vr-lane" style={{ "--k": from - coinAt } as React.CSSProperties}><span className="vr-coin" /></span>}
            </span>
          );
        })}
      </div>
      {list}
    </div>
  );
}

/** The five stations, drawn on a 40-unit square: a pledge seal, a bank inlet, the vault door, an opening gate, the receiver's badge. */
function Station({ i }: { i: number }) {
  const p = { className: "vr-fill" };
  return (
    <svg viewBox="0 0 40 40" width="44" height="44">
      {i === 0 && <><path {...p} d="M14 25L10.5 36.5l4.6-2.6 2.8 4 2.1-11.4zM26 25l3.5 11.5-4.6-2.6-2.8 4-2.1-11.4z" /><circle {...p} cx="20" cy="17" r="11" /><circle className="vr-cut" cx="20" cy="17" r="6.5" fill="none" strokeWidth="1.6" /></>}
      {i === 1 && <><rect {...p} x="5" y="6" width="30" height="14" rx="4" /><path className="vr-cut" d="M12 13h16" strokeWidth="2.6" strokeLinecap="round" /><path className="vr-line" d="M13 25.5l7 7 7-7" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>}
      {i === 2 && <>
        <defs>
          <radialGradient id="vr-steel" cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#f4f6f9" /><stop offset=".55" stopColor="#b9c2ce" /><stop offset="1" stopColor="#6e7987" /></radialGradient>
          <radialGradient id="vr-ice" cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#cfeafd" /><stop offset="1" stopColor="#7fb6dc" /></radialGradient>
        </defs>
        <circle className="vr-door" cx="20" cy="20" r="17.5" />
        {[0, 60, 120, 180, 240, 300].map((a) => <g key={a} transform={`rotate(${a} 20 20)`}><rect className="vr-bolt" x="18.6" y="4.6" width="2.8" height="4.4" rx="1.2" /></g>)}
        <g className="vr-dial"><circle cx="20" cy="20" r="6.6" fill="#4b5563" /><circle cx="20" cy="20" r="4.2" fill="#d6dbe2" /><path d="M20 13.4v3.4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" /></g>
      </>}
      {i === 3 && <><rect {...p} x="4" y="7" width="4" height="28" rx="1.5" /><rect {...p} x="32" y="7" width="4" height="28" rx="1.5" /><path {...p} d="M9 11l8 4.5v16L9 34zM31 11l-8 4.5v16l8 2.5z" /></>}
      {i === 4 && <><rect {...p} x="4" y="4" width="32" height="32" rx="9" /><circle className="vr-cut" cx="20" cy="15.5" r="4.6" fill="none" strokeWidth="2.4" /><path className="vr-cut" d="M11.5 29c1.6-4.6 4.8-6.8 8.5-6.8s6.9 2.2 8.5 6.8" fill="none" strokeWidth="2.4" strokeLinecap="round" /></>}
    </svg>
  );
}
