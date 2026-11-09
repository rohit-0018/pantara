"use client";
// The member's ongoing jobs as cards in the thread: a quest line (the state as a level), a countdown ring to the deadline, and a fold
// like the plan's bricks (design/29 §Job cards). The fold is a native <details>, so Enter, Space and aria-expanded are the browser's.
import { useState } from "react";
import Link from "next/link";
import type { JobCard, PlanCard } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { fmtDate } from "@/core/when";
import { Icon } from "@/ui/icons";
import { BrickShell, BrickHead, BrickBody } from "./BrickParts";

const LEVELS = ["open", "accepted", "delivered", "settled"];
const TONE: Record<string, { chip: string; ring: string; pip: string }> = {
  open: { chip: "bg-open-room text-open-deep", ring: "var(--color-open)", pip: "bg-open" },
  accepted: { chip: "bg-held-room text-held-deep", ring: "var(--color-held)", pip: "bg-held" },
  delivered: { chip: "bg-delivered-room text-delivered-deep", ring: "var(--color-delivered)", pip: "bg-delivered" },
  disputed: { chip: "bg-disputed-room text-disputed-deep", ring: "var(--color-disputed)", pip: "bg-disputed" },
};
const DAY = 86_400_000;
const eyebrow = "text-[10.5px] uppercase tracking-[0.14em] font-semibold text-ink-3";

function Ring({ card }: { card: JobCard }) {
  // the arc is rounded so the server's render and the browser's agree to the millisecond
  const [now] = useState(Date.now);
  if (!card.deadline) return <span aria-hidden className="size-10 grid place-items-center rounded-full bg-sunk text-ink-3 text-[15px]">∞</span>;
  const left = new Date(card.deadline).getTime() - now; const span = Math.max(DAY, new Date(card.deadline).getTime() - new Date(card.posted).getTime());
  const days = Math.ceil(left / DAY); const late = left < 0; const frac = late ? 1 : Math.min(1, Math.max(0.04, left / span)); const R = 16; const C = 2 * Math.PI * R;
  return (
    <span className="relative size-10 grid place-items-center" role="img" aria-label={late ? `${-days} days overdue` : days === 0 ? "due today" : `${days} day${days === 1 ? "" : "s"} left`}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="20" cy="20" r={R} fill="none" stroke="var(--color-line)" strokeWidth="3.5" />
        <circle cx="20" cy="20" r={R} fill="none" stroke={late || days <= 2 ? "var(--color-disputed)" : TONE[card.state]?.ring} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${(C * frac).toFixed(1)} ${C.toFixed(1)}`} suppressHydrationWarning />
      </svg>
      <span aria-hidden suppressHydrationWarning className="font-mono text-[11px] font-bold leading-none">{late ? "!" : days}</span>
    </span>
  );
}

function Level({ state }: { state: string }) {
  const at = state === "disputed" ? 2 : LEVELS.indexOf(state);
  return <span aria-hidden className="inline-flex items-center gap-[3px]">{LEVELS.map((l, i) => <span key={l} className={`h-1.5 w-3.5 rounded-full ${i <= at ? TONE[state]?.pip : "bg-line"}`} />)}</span>;
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-0.5 min-w-0"><dt className={eyebrow}>{label}</dt><dd className="text-[13px] text-ink break-words">{children}</dd></div>;
}

function Card({ c, i }: { c: JobCard; i: number }) {
  const tone = TONE[c.state] ?? TONE.open!;
  const level = c.state === "disputed" ? 3 : LEVELS.indexOf(c.state) + 1;
  return (
    <li className="arrive rounded-[18px] bg-surface border border-line transition-shadow has-[details[open]]:shadow-[0_10px_30px_-14px_rgba(29,19,32,0.28)]" style={{ "--rise": "8px", "--delay": `${Math.min(i, 6) * 60}ms` } as React.CSSProperties}>
      <details className="group">
        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer px-3.5 py-3 grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-x-3 gap-y-1 items-center rounded-[18px] hover:bg-paper/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <Ring card={c} />
          <span className="grid gap-0.5 min-w-0">
            <span className="font-semibold text-[14px] leading-[1.3] break-words">{c.title}</span>
            <span className="text-[12px] text-ink-3">{c.code} · {c.side === "posted" ? "you posted" : "you hold"}{c.deadline ? ` · due ${fmtDate(c.deadline)}` : ""}</span>
          </span>
          <span className="grid justify-items-end gap-1">
            <span className="font-mono text-[13px] font-semibold whitespace-nowrap">{fmt(BigInt(c.price), c.currency)}</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone.chip}`}>Lv {level} · {c.stateWord}</span>
          </span>
          <span aria-hidden className="grid place-items-center size-7 rounded-full text-ink-3 group-hover:bg-sunk group-open:bg-sunk group-open:text-ink group-open:rotate-180 transition-[transform,background-color] motion-reduce:transition-none"><Icon name="arrow" size={14} className="rotate-90" /></span>
        </summary>
        <div className="arrive px-3.5 pb-4 grid gap-3.5 text-[12.5px] text-ink-2" style={{ "--rise": "6px" } as React.CSSProperties}>
          <div className="h-px bg-line-2" aria-hidden />
          <Level state={c.state} />
          {c.about && <p className="text-[13px] leading-[1.55] text-ink break-words">{c.about}</p>}
          {c.next && <p className="text-[13px] font-semibold text-ink">{c.next.replace(/^./, (m) => m.toUpperCase())}</p>}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            <Fact label={c.side === "posted" ? "Held by" : "Posted by"}>{c.other ?? "Nobody yet"}</Fact>
            <Fact label="Money held">{c.held ?? "None held yet"}</Fact>
            <Fact label="Field">{c.field}</Fact>
            <Fact label="Done checks">{c.checks || "None written"}</Fact>
            {c.project && <Fact label="Project"><Link href={`/projects/${c.project.code}`} className="underline">{c.project.title}</Link></Fact>}
          </dl>
          <Link href={c.href} className="btn-depth btn-dark justify-self-start inline-flex items-center gap-2 h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold hover:opacity-90">Open {c.code} <Icon name="arrow" size={14} /></Link>
        </div>
      </details>
    </li>
  );
}

export function JobCards({ jobs }: { jobs: JobCard[] }) {
  return <ul className="grid gap-2" aria-label="Your ongoing jobs">{jobs.map((c, i) => <Card key={c.id} c={c} i={i} />)}</ul>;
}

export function PlanCards({ rows }: { rows: PlanCard[] }) {
  return (
    <ul className="stagger grid gap-2" aria-label="Rows of the plan">
      {rows.map((c) => (
        <BrickShell key={`${c.planId}-${c.seq}`} hue={{ id: c.fieldId, name: c.fieldName, hue: c.hue }}>
          <BrickHead r={{ ...c, price: c.price === null ? null : BigInt(c.price) }} hue={{ id: c.fieldId, name: c.fieldName, hue: c.hue }} after={c.after} />
          <BrickBody r={{ ...c, price: c.price === null ? null : BigInt(c.price) }} hue={{ id: c.fieldId, name: c.fieldName, hue: c.hue }} type={c.typeName ?? undefined} after={c.after} unlocks={c.unlocks}>
            <p className="text-[12px] text-ink-3">Currency {c.currency}. Change it by saying so, or open the plan on the right.</p>
          </BrickBody>
        </BrickShell>
      ))}
    </ul>
  );
}
