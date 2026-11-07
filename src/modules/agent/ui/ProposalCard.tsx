"use client";
// A card the agent drew for a write (design/29 §A proposal): what will happen, in plain words, and the member's press. Confirm runs the act
// as drawn; a money card is held to confirm, so a stray click never moves money; Not now closes it. Its state is the server's.
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { useFormCompany } from "@/ui/FormCompany";
import type { JobCard, PlanCard, ProposalChange } from "@/core/agent/turns";
import { JobCards } from "./JobCards";
import { Mark } from "@/ui/Mark";
import { BoardBricks } from "./board/BoardBricks";
import { confirmProposalAction, declineProposalAction } from "@/app/_actions/agent";

export type CardState = { state: string; says: string | null; href: string | null };
const HOLD_MS = 900;
const CUT_BRICKS = [["brand", 60], ["delivered", 90], ["open", 70], ["verified", 100], ["mute", 55], ["disputed", 80]] as const;
const SAID: Record<string, string> = { done: "Done", refused: "Not done", declined: "Not now", expired: "Ran out after 30 minutes; ask again for a fresh one", running: "Running…" };

export function ProposalCard({ id, act, tier, title, lines, changes, job, bricks, yes, no, initial }: { id: string; /** the act it runs: a cut draws its bricks stacking in */ act?: string; tier: "commit" | "money"; title: string; lines: string[]; changes?: ProposalChange[]; job?: JobCard; bricks?: PlanCard[]; yes?: string; no?: string; initial: CardState | null }) {
  const as = useFormCompany();
  const router = useRouter();
  const [s, setS] = useState<CardState>(initial ?? { state: "pending", says: null, href: null });
  const [pending, start] = useTransition();
  const [held, setHeld] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const decide = (yes: boolean) => start(async () => {
    const d = new FormData(); d.set("proposalId", id); d.set(OP_FIELD, crypto.randomUUID()); d.set(AS_FIELD, as);
    const o = (await (yes ? confirmProposalAction : declineProposalAction)(null, d)) as Outcome;
    setS(o.ok ? { state: yes ? "done" : "declined", says: o.says, href: o.href ?? null } : { state: o.code === "proposal-expired" ? "expired" : yes ? "refused" : s.state, says: o.says, href: o.href ?? null });
    router.refresh(); // the canvas, the conversation's note of what was done, the credits
  });
  const holdStart = () => {
    if (pending) return;
    let ticks = 0; const TICK = 30;
    timer.current = setInterval(() => {
      ticks += 1;
      const p = Math.min(1, (ticks * TICK) / HOLD_MS); setHeld(p);
      if (p >= 1) { holdStop(); decide(true); }
    }, TICK);
  };
  const holdStop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; setHeld(0); };
  const open = s.state === "pending";

  return (
    <section aria-label={`Proposed: ${title}`} data-card={s.state} className={`rounded-[18px] border ${tier === "money" ? "border-[var(--color-disputed)]" : "border-line"} bg-surface p-4 grid gap-3 max-w-[560px]`}>
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5 min-w-0">
          <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-ink-3">{tier === "money" ? "Moves money or cannot be undone" : "Needs your yes"}</span>
          <b className="text-[15px] leading-[1.3] break-words">{title}</b>
        </div>
        {!open && <span className={`shrink-0 rounded-full px-2.5 h-6 inline-flex items-center text-[11.5px] font-semibold ${s.state === "done" ? "bg-[var(--color-verified-room)] text-[var(--color-verified-deep)]" : "bg-sunk text-ink-2"}`}>{SAID[s.state] ?? s.state}</span>}
      </div>
      {act === "studio.decompose" && pending && <span role="status" className="flex items-center gap-3"><Mark size={24} className="mark-live mark-breathe" /><span className="grid leading-tight"><b className="text-[14px] font-semibold">Breaking it into jobs…</b><span className="text-[12px] text-ink-3">pricing each one from settled work</span></span></span>}
      {act === "studio.decompose" && open && !pending && (
        <span aria-hidden className="brick-stack flex items-end gap-1 h-7">
          {CUT_BRICKS.map(([c, h], i) => <span key={i} className="flex-1 rounded-[5px]" style={{ background: `var(--color-${c})`, height: `${h}%`, animationDelay: `${150 + i * 90}ms` }} />)}
        </span>
      )}
      {job && <JobCards jobs={[job]} />}
      {bricks && bricks.length > 0 && <BoardBricks bricks={bricks} label="Jobs this would post" />}
      {changes && changes.length > 0 && (
        <dl className="grid gap-2 text-[13px]" aria-label="What changes">
          {changes.map((c) => (
            <div key={c.label} className="grid gap-0.5">
              <dt className="text-[10.5px] uppercase tracking-[0.14em] font-semibold text-ink-3">{c.label}</dt>
              <dd className="break-words"><span className="text-ink-3 line-through">{c.before}</span> <span aria-hidden>→</span><span className="sr-only"> becomes </span> <b>{c.after}</b></dd>
            </div>
          ))}
        </dl>
      )}
      {lines.length > 0 && <ul className="grid gap-1 text-[13px] text-ink-2">{lines.map((l, i) => <li key={i} className="break-words">{l}</li>)}</ul>}
      {s.says && <p className={`text-[13px] ${s.state === "done" ? "text-ink" : "text-disputed-deep"}`} role="status">{s.says}{s.href && <> <Link href={s.href} className="underline font-semibold">Open it</Link></>}</p>}
      {open && (
        <div className="flex gap-2 flex-wrap items-center">
          {tier === "money" ? (
            <button type="button" disabled={pending} onPointerDown={holdStart} onPointerUp={holdStop} onPointerLeave={holdStop} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) holdStart(); }} onKeyUp={holdStop}
              className="relative overflow-hidden h-10 px-5 rounded-full bg-ink text-paper text-[13.5px] font-semibold disabled:opacity-60 select-none touch-none">
              <span aria-hidden className="absolute inset-y-0 left-0 bg-[var(--color-disputed)] opacity-60" style={{ width: `${held * 100}%` }} />
              <span className="relative">{pending ? "Doing it…" : "Hold to confirm"}</span>
            </button>
          ) : (
            <button type="button" disabled={pending} onClick={() => decide(true)} className="h-10 px-5 rounded-full bg-brand text-ink text-[13.5px] font-semibold disabled:opacity-60">{pending ? "Doing it…" : yes ?? "Confirm"}</button>
          )}
          <button type="button" disabled={pending} onClick={() => decide(false)} className="h-10 px-4 rounded-full text-[13.5px] font-semibold text-ink-2 hover:bg-sunk disabled:opacity-60">{no ?? "Not now"}</button>
        </div>
      )}
    </section>
  );
}
