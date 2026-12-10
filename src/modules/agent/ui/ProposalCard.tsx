"use client";
// A card the agent drew for a write (design/29 §A proposal): what will happen, in plain words, and the member's press. Confirm runs the act
// as drawn; a money card is held to confirm, so a stray click never moves money; Not now closes it. Its state is the server's.
import { useEffect, useRef, useState, useTransition } from "react";
import { FRESH } from "./turnStream";
// only these start on their own, whatever a part says: a plan cut, or a project the member asked for (owner 2026-12-03)
const AUTO_ACTS = new Set(["studio.decompose", "projects.create", "projects.fromPlan", "projects.fromPieces"]);
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { useFormCompany } from "@/ui/FormCompany";
import type { JobCard, PlanCard, ProposalChange } from "@/core/agent/turns";
import { JobCards } from "./JobCards";
import { BoardBricks } from "./board/BoardBricks";
import { CutMap } from "./board/CutMap";
import { confirmProposalAction, declineProposalAction } from "@/app/_actions/agent";
import { setAiVersionsAction } from "@/app/_actions/studio-ai";
import { Button } from "@/ui/prim";
import { FailLine, TryAgain, AgainIcon, LOST } from "./Failed";
import { askReviewRun } from "@/modules/projects/ui/map-model";

export type CardState = { state: string; says: string | null; href: string | null };
const HOLD_MS = 900;
/** core/agent/proposals RETRY_CODE: nothing came back whole and nothing was charged, so the same card is pressed again (a client file cannot
 *  import that server module) */
const RETRY = "cannot-cut-retry";
/** past the server's own five minutes for a run that never came back (core/agent/proposals STALE_RUN), the card can be pressed again */
const STALE_MS = 330_000;
const POLL_MS = 5000;
const keyOf = (c: CardState | null) => (c ? `${c.state}|${c.says ?? ""}|${c.href ?? ""}` : "");
/** What a press came back with, as the card's state: a retry keeps the card to press, one still running or already decided says so. */
export function afterPress(o: Outcome | null, yes: boolean, was: CardState): CardState {
  if (!o) return { state: "pending", says: LOST, href: null }; // it never came back: the card stays to press, the server decides what is true
  if (o.ok) return { state: yes ? "done" : "declined", says: o.says, href: o.href ?? null };
  const by: Record<string, string> = { [RETRY]: "pending", "proposal-expired": "expired", "proposal-replaced": "replaced", "proposal-running": "running", "proposal-done": "done", "proposal-declined": "declined" };
  const state = by[o.code] ?? (yes ? "refused" : was.state);
  return { state, says: ["running", "done", "declined"].includes(state) && o.code !== RETRY ? null : o.says, href: o.href ?? null };
}
/** A card that did not run and can be pressed again: its press came back without an answer, or never came back. */
export const failed = (s: CardState) => s.state === "pending" && !!s.says;
// a cut's answer is its first line; the reasons are on the canvas (client 2026-11-07), the credits on the ring (user 2026-11-26: "remove credits")
/** A done cut says its count and its key figures (client call 2026-11-26, 06:45), the rest is the plan's (a "." inside a sum is not an end). */
export const cutSays = (s: string) => /^Cut into (?:[^.]|\.(?!\s|$))*\.(?: Key figures: (?:[^.]|\.(?!\s|$))*\.)?/.exec(s)?.[0] ?? s;
// a Pantara AI card says what it makes, and once made, that it is being made (user 2026-11-26: "too much unwanted text"): how long it takes,
// the balance and the refund promise go; the live card under it shows the making, the ring the credits
const AI_WORK = new Set(["studio.runAiWork", "studio.changeAiWork"]);
const aiLines = (lines: string[]) => [...lines.filter((l) => !/come back if it fails\.$/.test(l)).slice(0, 1), ...lines.filter((l) => l.startsWith("Recommended: ")).slice(0, 1)]; // the recommended model stays (client 2026-12-02)
/** "Pantara AI makes job 12 for 10 credits" said short: "Job 12 · 10 credits". */
export const rowOf = (title: string) => { const m = /job (\d+) for (\d+) credits?/i.exec(title); return m ? `Job ${m[1]} · ${m[2]} credit${m[2] === "1" ? "" : "s"}` : null; };
/** "A colour SVG logo for Crumb & Co with…" said as its kind: "Colour SVG logo". */
export const pieceName = (line: string) => { const k = line.replace(/^(an?|the)\s+/i, "").split(/\s+(?:for|of|with|covering|that)\s+|[,.;:(]/i)[0]!.trim().slice(0, 48); return k ? k[0]!.toUpperCase() + k.slice(1) : line; };
const creditsIn = (title: string) => { const m = /for (\d+) credits?/i.exec(title); return m ? `${m[1]} credit${m[1] === "1" ? "" : "s"}` : ""; };
const aiSays = (state: string, says: string) => state === "done" ? "Started, it lands here when made" : says;
const SAID: Record<string, string> = { done: "Done", refused: "Not done", declined: "Not now", expired: "Ran out", replaced: "Replaced", running: "Running…" };

// key elements, not paragraphs (call 2026-11-07 17:30), and less of them (user 2026-11-24): the goal on one line, a budget or a raise
// that was said as a chip. "Budget: not said" and the fold of answers it rests on went: the conversation above already holds both.
export function CutFacts({ lines }: { lines: string[] }) {
  const [goal, ...rest] = lines;
  // main's floor ("Budget: over £X") is a chip too; main's other lines (how many questions the plan will assume) say under it
  const money = rest.filter((l) => /^(Budget it will use: |Budget: over |To raise: )/.test(l)), said = rest.filter((l) => !money.includes(l) && !/^Budget: not said$/.test(l));
  return (
    <div className="grid gap-2 text-[13px] text-ink-2">
      {goal && <p className="truncate" title={goal}>{goal}</p>}
      {money.length > 0 && <ul className="flex flex-wrap gap-1.5" aria-label="Money">{money.map((m) => <li key={m} className="rounded-full bg-sunk px-2.5 py-1 text-[12px] font-semibold text-ink">{m.replace("Budget it will use", "Budget")}</li>)}</ul>}
      {said.length > 0 && (
        <details className="grid gap-1.5"> {/* the cut's notes, labelled as the client asked (21 Nov call 01:08:33; 24 Nov S4b); folded, the card says less (user 2026-11-26) */}
          <summary className="cursor-pointer text-[12px] font-semibold text-ink-3 hover:text-ink">Pantara AI notes · {said.length}</summary>
          <ul className="grid gap-1 mt-1.5">{said.map((l, i) => <li key={i} className="rounded-[10px] border-l-[3px] border-[var(--color-gold)] bg-[var(--color-held-room)] px-2.5 py-1.5 text-[12.5px] text-ink break-words">{l}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

export const SAID_YES = "pantara:said-yes";

/** "How many versions?" before Pantara AI makes a new logo (client call 2026-11-26, 17:39: "how many copies should I make?"): a press sets the
 *  number of directions on the waiting quote (studio.setAiVersions, free), and the run draws that many at the same price. */
export function Versions({ quoteId, n }: { quoteId: string; n: number }) {
  const as = useFormCompany();
  const [picked, setPicked] = useState(n);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const pick = (v: number) => { if (v === picked) return; const was = picked; setPicked(v); setErr(null); start(async () => {
    const d = new FormData(); d.set("quoteId", quoteId); d.set("versions", String(v)); d.set(OP_FIELD, crypto.randomUUID()); d.set(AS_FIELD, as);
    const o = (await setAiVersionsAction(null, d).catch(() => ({ ok: false, says: "Not saved, try again" }))) as Outcome;
    if (!o.ok) { setPicked(was); setErr(o.says); }
  }); };
  return (
    <div role="group" aria-label="How many versions?" className="flex flex-wrap items-center gap-2">
      <span className="text-[12.5px] font-semibold text-ink-2">How many versions?</span>
      <span className="inline-flex gap-0.5 rounded-full bg-sunk p-0.5">
        {[1, 3, 5].map((v) => <button key={v} type="button" aria-pressed={picked === v} disabled={pending} onClick={() => pick(v)} className={`h-7 min-w-9 px-2.5 rounded-full text-[12px] font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-ink ${picked === v ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:bg-surface hover:text-ink"}`}>{v}</button>)}
      </span>
      <span className="text-[12px] text-ink-3">{err ?? "Same price"}</span>
    </div>
  );
}

export function ProposalCard({ id, planId, act, tier, title, lines, changes, job, bricks, yes, no, initial, auto, compact, versions }: { /** a new logo's directions, picked here (call 2026-11-26, 17:39) */ versions?: { quoteId: string; n: number }; /** one line of a batch of Pantara AI's jobs (AiBatch): its title, what it makes, Make and Skip (owner 2026-11-28) */ compact?: boolean; /** a break-down drawn in the newest answer, or a project the member asked for, starts by itself (user 2026-11-26; owner 2026-12-03) */ auto?: boolean; /** credits a break-down takes at the picked model */ cost?: number; id: string; /** the plan a post card is for: its own Run section opens the confirm sheet */ planId?: string; /** the act it runs: a cut draws its map splitting */ act?: string; tier: "commit" | "money"; title: string; lines: string[]; changes?: ProposalChange[]; job?: JobCard; bricks?: PlanCard[]; yes?: string; no?: string; initial: CardState | null }) {
  const as = useFormCompany();
  const router = useRouter();
  const [s, setS] = useState<CardState>(initial ?? { state: "pending", says: null, href: null });
  // the press in flight, its own flag: the page read again after it (router.refresh) is never part of it, so a slow or superseded read
  // cannot hold the card on "Breaking it into jobs" with no button under it (Kirill 2026-12-08)
  const [busy, setBusy] = useState(false);
  const flying = useRef(false);
  const [held, setHeld] = useState(0);
  const [ranOut, setRanOut] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const decide = async (yes: boolean) => {
    if (flying.current) return;
    const sheet = yes && act === "studio.postPlan" ? askReviewRun(planId) : "none"; // the plan's own confirm sheet posts it when the page shows one (QA 2026-12-10 #2)
    if (sheet === "opened") return;
    if (sheet === "busy") { setS((was) => ({ ...was, says: "This plan's confirm sheet can't open now: close it, or tick a job in Run this project, then press again." })); return; }
    flying.current = true; setBusy(true); setRanOut(false);
    const d = new FormData(); d.set("proposalId", id); d.set(OP_FIELD, crypto.randomUUID()); d.set(AS_FIELD, as);
    // a dropped connection or a server error says so on the card in one line, never the page's error screen (design/38 #23)
    const o = (await (yes ? confirmProposalAction : declineProposalAction)(null, d).catch(() => null)) as Outcome | null;
    flying.current = false; setBusy(false);
    setS((was) => afterPress(o, yes, was));
    router.refresh(); // the canvas, the conversation's note of what was done, the credits
  };
  // the server's word once it changes (a refresh, a card drawn again under the stored turn), unless a press is in flight: a run left
  // mid-way by a dropped connection settles here
  const seen = useRef(keyOf(initial));
  useEffect(() => {
    const k = keyOf(initial);
    if (k === seen.current) return;
    seen.current = k;
    if (initial && !flying.current) setS(initial);
  }, [initial]);
  // a run this card did not start, or whose answer never reached it: the page is read again until it settles; past the server's own limit
  // it can be pressed again
  const waiting = s.state === "running" && !busy;
  useEffect(() => {
    if (!waiting) return;
    const since = Date.now();
    const t = setInterval(() => { if (Date.now() - since > STALE_MS) { clearInterval(t); setRanOut(true); } else if (!document.hidden) router.refresh(); }, POLL_MS);
    return () => clearInterval(t);
  }, [waiting, router]);
  const started = useRef(false);
  useEffect(() => { if (auto && !!act && AUTO_ACTS.has(act) && !initial && !started.current && FRESH.delete(id)) { started.current = true; void decide(true); } });
  // the member's own "yes" typed in the box presses the card waiting, a money card excepted (user 2026-11-25)
  useEffect(() => {
    if (tier === "money" || s.state !== "pending") return;
    const said = (e: Event) => { if ((e as CustomEvent<string>).detail === id) void decide(true); };
    window.addEventListener(SAID_YES, said);
    return () => window.removeEventListener(SAID_YES, said);
  });
  const holdStart = () => {
    if (busy) return;
    let ticks = 0; const TICK = 30;
    timer.current = setInterval(() => {
      ticks += 1;
      const p = Math.min(1, (ticks * TICK) / HOLD_MS); setHeld(p);
      if (p >= 1) { holdStop(); void decide(true); }
    }, TICK);
  };
  const holdStop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; setHeld(0); };
  const stale = waiting && ranOut;
  /** it did not run and can be pressed again: one short line and Try again (Kirill 2026-12-08) */
  const again = !busy && (failed(s) || stale);
  const open = s.state === "pending" || stale;
  const cut = act === "studio.decompose";
  /** a cut on its way, pressed here or still running on the server: the map splits and says so, the one loader on the card */
  const cutting = cut && (busy || (waiting && !ranOut));
  const lost = stale ? "Took longer than five minutes" : s.says;

  if (compact) return (
    <section id={`card-${id}`} tabIndex={-1} aria-label={`Proposed: ${title}`} data-card={again ? "failed" : s.state} className="grid gap-1 py-2.5 first:pt-1 last:pb-1">
      <div className="flex items-center gap-3">
        {/* its name, then what it makes in one line (owner 2026-12-05: three full sentences made the card too big) */}
        <div className="min-w-0 flex-1 grid">
          <b className="text-[13.5px] font-semibold leading-snug truncate">{pieceName(aiLines(lines)[0] ?? title)}</b>
          <span className="text-[12px] text-ink-3 truncate" title={aiLines(lines)[0]}>{aiLines(lines)[0] ?? title}</span>
        </div>
        {open ? (
          <span className="flex shrink-0 items-center gap-1">
            <span className="mr-1 text-[12px] text-ink-3 tabular-nums">{creditsIn(title)}</span>
            <button type="button" disabled={busy} onClick={() => void decide(true)} className="again-btn btn-depth h-8 px-3.5 inline-flex items-center gap-1.5 rounded-full bg-brand text-[#1b1420] text-[12.5px] font-semibold disabled:opacity-60">{busy ? "Starting…" : again ? <><AgainIcon />Try again</> : "Make"}</button>
            <button type="button" disabled={busy} onClick={() => void decide(false)} className="h-8 px-2.5 rounded-full text-[12.5px] font-semibold text-ink-3 hover:bg-sunk hover:text-ink disabled:opacity-60">Skip</button>
          </span>
        ) : <span className={`shrink-0 rounded-full px-2.5 h-6 inline-flex items-center text-[11.5px] font-semibold ${s.state === "done" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{s.state === "done" ? "Started" : SAID[s.state] ?? s.state}</span>}
      </div>
      {again ? <FailLine says={lost} /> : s.says && s.state !== "done" && <p className="text-[12.5px] text-disputed-deep" role="status">{s.says}</p>}
    </section>
  );

  return (
    <section id={`card-${id}`} tabIndex={-1} data-tier={tier === "money" ? "money" : undefined} aria-label={`Proposed: ${title}`} data-card={again ? "failed" : s.state} aria-busy={busy || cutting || undefined} className={`rounded-[18px] border ${tier === "money" ? "border-[var(--color-disputed)]" : "border-line"} bg-surface p-4 grid gap-3 max-w-[560px]`}>
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5 min-w-0">
          {tier === "money" && <span className="text-[12px] font-semibold text-ink-3">Moves money or cannot be undone</span>}
          <b className="text-[15px] leading-[1.3] break-words">{title}</b>
        </div>
        {!open && !cutting && <span className={`shrink-0 rounded-full px-2.5 h-6 inline-flex items-center text-[11.5px] font-semibold ${s.state === "done" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{SAID[s.state] ?? s.state}</span>}
      </div>
      {/* the map plays while a cut runs and once before it; a cut that failed shows its line instead, not a map that looks busy */}
      {cut && (cutting || (open && !again)) && <CutMap live={cutting} status={cutting ? "Breaking it into jobs" : undefined} />}
      {job && <JobCards jobs={[job]} />}
      {bricks && bricks.length > 0 && <BoardBricks bricks={bricks} label="Jobs this would post" />}
      {changes && changes.length > 0 && (
        <dl className="grid gap-2 text-[13px]" aria-label="What changes">
          {changes.map((c) => (
            <div key={c.label} className="grid gap-0.5">
              <dt className="text-[12px] font-semibold text-ink-3">{c.label}</dt>
              <dd className="break-words"><span className="text-ink-3 line-through">{c.before}</span> <span aria-hidden>→</span><span className="sr-only"> becomes </span> <b>{c.after}</b></dd>
            </div>
          ))}
        </dl>
      )}
      {cut ? <CutFacts lines={lines} />
        : act && AI_WORK.has(act) ? (open && aiLines(lines).map((l) => <p key={l} className="text-[13px] leading-[1.5] text-ink-2 line-clamp-2 break-words">{l}</p>))
        : lines.length > 0 && !(bricks && bricks.length > 0) /* the bricks drawn above say it; the lines under them went (user 2026-11-28) */ && <ul className="grid gap-1 text-[13px] text-ink-2">{lines.map((l, i) => <li key={i} className="break-words">{l}</li>)}</ul>}
      {act === "studio.runAiWork" && versions && open && !busy && !again && <Versions quoteId={versions.quoteId} n={versions.n} />}
      {/* a failure is this one line on the card, and the chat adds no second one under it (Kirill 2026-12-08: "one sentence is enough") */}
      {again ? <FailLine says={lost} />
        : s.says && !cutting && <p className={`text-[13px] ${s.state === "done" ? "text-ink" : "text-disputed-deep"}`} role="status">{cut && s.state === "done" ? cutSays(s.says) : act && AI_WORK.has(act) ? aiSays(s.state, s.says) : s.says}{s.href && <> <Link href={s.href} className="underline font-semibold">Open it</Link></>}</p>}
      {/* while a cut runs its map says so in one line: no "Doing it…" button under it saying it again (client call 2026-11-26, 06:24) */}
      {open && !cutting && (
        <div className="flex gap-2 flex-wrap items-center">
          {tier === "money" ? (
            <button type="button" disabled={busy} onPointerDown={holdStart} onPointerUp={holdStop} onPointerLeave={holdStop} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) holdStart(); }} onKeyUp={holdStop}
              className="btn-depth btn-dark relative overflow-hidden h-10 px-5 rounded-full bg-ink text-paper text-[13.5px] font-semibold disabled:opacity-60 select-none touch-none">
              <span aria-hidden className="absolute inset-y-0 left-0 bg-[var(--color-disputed)] opacity-60" style={{ width: `${held * 100}%` }} />
              <span className="relative">{busy ? "Doing it…" : again ? "Hold to try again" : "Hold to confirm"}</span>
            </button>
          ) : again ? <TryAgain onPress={() => void decide(true)} busy={busy} />
            : <Button type="button" tone="brand" disabled={busy} aria-busy={busy || undefined} onClick={() => void decide(true)}>{busy ? "Doing it…" : yes ?? "Confirm"}</Button>}
          <button type="button" disabled={busy} onClick={() => void decide(false)} className="h-10 px-4 rounded-full text-[13.5px] font-semibold text-ink-2 hover:bg-sunk disabled:opacity-60">{no ?? "Not now"}</button>
        </div>
      )}
    </section>
  );
}
