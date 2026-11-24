"use client";
// A brick's details, opened from the map: where it stands, who holds it, its price and date, what it waits on, Pantara AI's part, one
// way on, and below it the controls the steps list carries (drawn by the server and passed in).
import { useEffect, useRef } from "react";
import Link from "next/link";
import type { MapNode } from "../../map";
import { AiBadge, StateMark, Tag, type AiShown } from "./marks";

const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");
const primary = "btn-depth h-10 px-4 rounded-full bg-brand text-[#1b1420] text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-brand-lo";

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="rounded-[10px] bg-sunk px-3 py-2 grid gap-0.5 min-w-0"><dt className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3">{k}</dt><dd className="text-[13px] font-semibold text-ink truncate">{v}</dd></div>;
}

/** Focus the details; beside the map they are already in view, under it (a phone) they are scrolled up into it. */
export function bringIn(el: HTMLElement | null) {
  if (!el) return;
  el.focus({ preventScroll: true });
  if (window.matchMedia("(min-width: 1024px)").matches) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.closest("section")?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
}

export function NodeDetails({ n, ai, slot, onClose }: { n: MapNode; ai: AiShown | null; slot?: React.ReactNode; onClose: () => void }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { bringIn(head.current); }, [n.id]);
  const notes = [
    n.blockedBy.length > 0 && `Cannot be taken until ${and(n.blockedBy)} ${n.blockedBy.length > 1 ? "close" : "closes"}.`,
    n.unseenBlockers > 0 && `Waits on ${n.unseenBlockers} step${n.unseenBlockers === 1 ? "" : "s"} you cannot see.`,
  ].filter((x): x is string => !!x);
  const madeInPreview = ai?.state === "done" && ai.preview;
  const way = n.kind === "job" ? { href: n.href!, word: "Open the job" }
    : ai?.state === "done" && n.ai?.href ? { href: n.ai.href, word: "Open the result" }
    : n.ai?.state === "failed" && n.ai.href ? { href: n.ai.href, word: "See what happened" }
    : n.sample || madeInPreview ? { href: n.href!, word: "Open in the Studio" }
    : n.ai ? { href: n.href!, word: "Ask Pantara AI in the Studio" } : { href: n.href!, word: "Open the plan" };
  return (
    <section aria-labelledby="nd-title" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }} className="grid gap-3.5 p-4 content-start scroll-mb-24 lg:scroll-mb-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-[11.5px] font-semibold min-w-0" style={{ background: `color-mix(in srgb, ${n.field.solid} 16%, var(--color-surface))` }}>
          <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: n.field.solid }} /><span className="hue-ink truncate" style={{ "--hue-ink": n.field.deep } as React.CSSProperties}>{n.field.name}</span>
        </span>
        {n.code && !n.sample && <span className="font-mono text-[11.5px] text-ink-3">{n.code}</span>}
        {n.sample && <Tag>Sample</Tag>}
        <button type="button" onClick={onClose} aria-label="Close the details" className="ml-auto grid place-items-center size-8 shrink-0 rounded-full bg-sunk text-ink-2 hover:text-ink hover:bg-line cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <svg aria-hidden width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
      <h3 id="nd-title" ref={head} tabIndex={-1} className="text-[18px] font-semibold leading-[1.25] tracking-[-0.01em] text-ink outline-none break-words">{n.title}</h3>
      <div className="flex items-center gap-2 flex-wrap">{ai ? <AiBadge ai={ai} /> : <StateMark state={n.state} word={n.label} />}{n.mine && <span className="rounded-full bg-sunk px-2 h-[22px] inline-flex items-center text-[11px] font-semibold text-ink-2">Yours</span>}</div>
      {n.kind === "job" ? (
        <dl className="grid grid-cols-2 gap-2">
          <Fact k="Price" v={n.price ?? "None"} /><Fact k="Due" v={n.due ?? "No date"} />
          <Fact k="Who" v={n.holder ?? "Nobody yet"} /><Fact k="Frees" v={n.frees ? `${n.frees} when it closes` : "Nothing"} />
          {n.waitsOn.length > 0 && <div className="col-span-2"><Fact k="Waits on" v={n.waitsOn.join(", ")} /></div>}
        </dl>
      ) : (
        <dl className="grid grid-cols-2 gap-2">
          <Fact k={n.ai ? "Makes" : "Price"} v={n.ai ? n.ai.what ?? "Its own part" : n.price ?? "No price yet"} />
          <Fact k="Frees" v={n.frees ? `${n.frees} after it` : "Nothing"} />
        </dl>
      )}
      {notes.length > 0 && <div className="grid gap-1 text-[12.5px] text-ink-2">{notes.map((t) => <p key={t}>{t}</p>)}</div>}
      {(n.sample || madeInPreview) && <p className="text-[12.5px] text-ink-2 leading-[1.5]">{madeInPreview ? "Made in the preview run: nothing was made or charged." : "A sample: how Pantara AI's bricks sit on the map. Plan the real ones in the Studio."}</p>}
      <Link href={way.href} className={primary}>{way.word}</Link>
      {slot && <div className="grid gap-3 pt-3.5 border-t border-line">{slot}</div>}
    </section>
  );
}
