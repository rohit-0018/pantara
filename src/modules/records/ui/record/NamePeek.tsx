"use client";
// Another company's name on a record answers a resting pointer (client call 2026-11-26, 36:56: "when you hover over someone's name, let's
// have an animation please"): a line draws in under it, and after a beat a small card rises with its mark, its Trust Score as it shows it
// to you, the work it confirmed for this company, and a door to its record. Only what the page already knows is in it, never a made-up
// figure. A mouse nicety: the name stays a plain link, the card is hidden from a screen reader and out of the tab order, a touch never
// opens it.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Faced } from "@/ui/FaceName";
import { initialsFor } from "./initials";
import "./peek.css";

const W = 280;
const OPEN_MS = 380; // a pointer passing over a name on its way down the page opens nothing
const SHUT_MS = 160; // long enough to cross the gap between the name and its card


/** What the card says besides the name: the score as this viewer may read it (null: kept from them; absent: not known here), and the
 *  jobs this company confirmed for the record's company, named by `of`. */
export type PeekFacts = { score?: number | null; jobs?: number; of?: string };

export function NamePeek({ name, handle, face, score, jobs, of, className }: { name: string; handle: string; face?: string | null; className?: string } & PeekFacts) {
  const anchor = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [at, setAt] = useState<React.CSSProperties | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!at) return;
    const shut = () => { clearTimeout(timer.current); setAt(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); };
    window.addEventListener("scroll", shut, { capture: true, passive: true });
    window.addEventListener("resize", shut);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("scroll", shut, { capture: true }); window.removeEventListener("resize", shut); window.removeEventListener("keydown", esc); };
  }, [at]);

  const place = () => {
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8));
    setAt(window.innerHeight - r.bottom < 240 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  };
  const enter = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") return; clearTimeout(timer.current); if (!at) timer.current = setTimeout(place, OPEN_MS); };
  const leave = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") return; clearTimeout(timer.current); timer.current = setTimeout(() => setAt(null), SHUT_MS); };
  // the card is the name's child in React's tree, so moving onto it is not leaving the name; a press on the name itself shuts it
  const press = (e: React.PointerEvent) => { if (anchor.current?.contains(e.target as Node)) { clearTimeout(timer.current); setAt(null); } };

  // an inline link ignores truncate: a name asked to clip is a box as wide as its column at most, so a long one ends in an ellipsis on a phone
  const clip = /\btruncate\b/.test(className ?? "");
  return (
    <span ref={anchor} className={clip ? "block min-w-0" : "inline"} onPointerEnter={enter} onPointerLeave={leave} onPointerDown={press}>
      <Link href={`/record/${handle}`} className={`rec-namelink ${clip ? "inline-block max-w-full align-top" : ""} ${className ?? ""}`}><Faced face={face}>{name}</Faced></Link>
      {at && createPortal(
        <div aria-hidden style={{ ...at, width: W }} className={`rec-peek-card fixed z-[60] max-w-[calc(100vw-16px)] rounded-[22px] bg-surface border border-line shadow-[var(--lift-1)] text-ink ${at.bottom !== undefined ? "origin-bottom-left" : "origin-top-left"}`}>
          <Card name={name} handle={handle} face={face} score={score} jobs={jobs} of={of} />
        </div>,
        document.body,
      )}
    </span>
  );
}

function Card({ name, handle, face, score, jobs, of }: { name: string; handle: string; face?: string | null } & PeekFacts) {
  const facts = [
    ...(score !== undefined ? [{ label: "Trust Score", value: score ?? "Private" }] : []),
    ...(jobs ? [{ label: of ? `Confirmed for ${of}` : "Confirmed here", value: jobs }] : []),
  ];
  return (
    <Link href={`/record/${handle}`} tabIndex={-1} className="group/peek grid gap-3.5 p-4">
      <span className="flex items-center gap-3 min-w-0">
        <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[14px] bg-sunk font-display font-[800] text-[15px] text-ink-2">{initialsFor(name, handle)}</span>
        <span className="grid gap-0.5 min-w-0">
          <span className="font-display font-[800] text-[16px] leading-[1.15] tracking-[-0.02em] truncate"><Faced face={face}>{name}</Faced></span>
          <span className="text-[12.5px] text-ink-3 truncate">@{handle}</span>
        </span>
      </span>
      {facts.length > 0 && (
        <span className="flex gap-2">
          {facts.map((f) => (
            <span key={f.label} className="flex-1 min-w-0 rounded-[14px] bg-sunk px-3 py-2.5 grid gap-1 content-start">
              <span className="text-[11.5px] font-semibold text-ink-3 truncate">{f.label}</span>
              <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em] tabular-nums">{f.value}</span>
            </span>
          ))}
        </span>
      )}
      <span className="inline-flex items-center justify-center gap-1.5 h-9 rounded-full text-[13px] font-semibold shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors group-hover/peek:bg-[color:var(--tint-brand)]">
        Open the record
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>
    </Link>
  );
}
