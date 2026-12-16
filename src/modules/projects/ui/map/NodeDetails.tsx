"use client";
// A brick's details, opened from the map (client call 2026-11-26): its card's picture, where it stands, who holds it, its price and date,
// what it waits on, its checks (14:43), what got done shown in place with Merge beside finished parallel work (20:07), Move for the owner
// (14:08), one way on, and below it the controls the steps list carries (drawn by the server and passed in).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { MapNode } from "../../map";
import { BrickTags, Checks } from "../brick/BrickCard";
import type { BrickExtra } from "../brick/extras";
import { Soon } from "../Soon";
import { MERGE_ICON } from "../DoneResult";
import { WorkResult } from "../WorkResult";
import { AiBadge, StateMark, Tag, type AiShown } from "./marks";

const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");
const primary = "btn-depth h-10 px-4 rounded-full bg-brand text-[#1b1420] text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-brand-lo";
const quiet = "h-9 px-3.5 rounded-full border border-line bg-surface text-[13px] font-semibold text-ink inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="rounded-[10px] bg-sunk px-3 py-2 grid gap-0.5 min-w-0"><dt className="text-[12px] font-semibold text-ink-3">{k}</dt><dd className="text-[13px] font-semibold text-ink leading-[1.35] [overflow-wrap:anywhere]">{v}</dd></div>;
}

/** Focus the details; beside the map they are already in view, under it (a phone) they are scrolled up into it. */
export function bringIn(el: HTMLElement | null) {
  if (!el) return;
  el.focus({ preventScroll: true });
  if (window.matchMedia("(min-width: 1024px)").matches) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.closest("section")?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
}

export function NodeDetails({ n, ai, x, slot, onClose, titleOf = (c) => c, parallel = false, onMove }: {
  n: MapNode; ai: AiShown | null; x?: BrickExtra; slot?: React.ReactNode; onClose: () => void;
  /** a job's title from its code, so no code is shown */ titleOf?: (code: string) => string;
  /** it ran beside other work in its step, so a finished one can be merged in */ parallel?: boolean; /** the owner moves it on the map */ onMove?: () => void;
}) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { bringIn(head.current); }, [n.id]);
  const [shut, setShut] = useState<string | null>(null); // a finished piece shows itself as the details open; Hide folds it
  const showing = !!x?.result && shut !== n.id;
  const waits = n.blockedBy.map(titleOf);
  const notes = [
    waits.length > 0 && `Cannot be taken until ${and(waits)} ${waits.length > 1 ? "close" : "closes"}.`,
    n.unseenBlockers > 0 && `Waits on ${n.unseenBlockers} step${n.unseenBlockers === 1 ? "" : "s"} you cannot see.`,
  ].filter((t): t is string => !!t);
  const madeInPreview = ai?.state === "done" && ai.preview;
  const done = n.state === "done" || ai?.state === "done";
  const way = n.kind === "job" ? { href: n.href!, word: "Open the job" }
    : ai?.state === "done" && n.ai?.href ? { href: n.ai.href, word: "Open the full page" }
    : n.ai?.state === "failed" && n.ai.href ? { href: n.ai.href, word: "See what happened" }
    : n.sample || madeInPreview || n.ai ? null : { href: n.href!, word: "Open the plan" }; // no door to the Studio from here (client call 2026-11-24, 41:02)
  return (
    <section aria-labelledby="nd-title" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }} className="grid gap-3.5 p-4 content-start scroll-mb-24 lg:scroll-mb-0 min-w-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-full text-[11.5px] font-semibold min-w-0" style={{ background: `color-mix(in srgb, ${n.field.solid} 16%, var(--color-surface))` }}>
          <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: n.field.solid }} /><span className="hue-ink truncate" style={{ "--hue-ink": n.field.deep } as React.CSSProperties}>{n.field.name}</span>
        </span>
        {n.sample && <Tag>Sample</Tag>}
        <button type="button" onClick={onClose} aria-label="Close the details" className="ml-auto grid place-items-center size-8 shrink-0 rounded-full bg-sunk text-ink-2 hover:text-ink hover:bg-line cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <svg aria-hidden width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
      <h3 id="nd-title" ref={head} tabIndex={-1} className="text-[18px] font-semibold leading-[1.25] tracking-[-0.01em] text-ink outline-none break-words">{n.title}</h3>
      <div className="flex items-center gap-2 flex-wrap">
        {ai && !n.hold ? <AiBadge ai={ai} /> : <StateMark state={n.state} word={n.label} />}
        {n.mine && <span className="rounded-full bg-sunk px-2 h-[22px] inline-flex items-center text-[11px] font-semibold text-ink-2">Yours</span>}
        <BrickTags ai={x?.ai} optional={x?.optional} />
      </div>
      {n.kind === "job" ? (
        <dl className="grid grid-cols-2 gap-2">
          <Fact k="Price" v={n.price ?? "None"} /><Fact k="Due" v={n.due ?? "No date"} />
          <Fact k="Who" v={n.holder ?? "Nobody yet"} /><Fact k="Frees" v={n.frees ? `${n.frees} when it closes` : "Nothing"} />
          {n.waitsOn.length > 0 && <div className="col-span-2"><Fact k="Waits on" v={n.waitsOn.map(titleOf).join(", ")} /></div>}
        </dl>
      ) : (
        <dl className="grid grid-cols-2 gap-2">
          <Fact k={n.ai ? "Makes" : "Price"} v={n.ai ? n.ai.what ?? "Its own part" : n.price ?? "No price yet"} />
          <Fact k="Frees" v={n.frees ? `${n.frees} after it` : "Nothing"} />
        </dl>
      )}
      {x?.doer && (
        <div className="rounded-[10px] bg-sunk px-3 py-2 grid gap-0.5">{/* who does it, and why (Checklist 29) */}
          <span className="text-[12px] font-semibold text-ink-3">Who does it</span>
          <span className="text-[13px] font-semibold text-ink">{x.doer.label}</span>
          <span className="text-[12.5px] leading-[1.45] text-ink-2">{x.doer.why}</span>
        </div>
      )}
      {notes.length > 0 && <div className="grid gap-1 text-[12.5px] text-ink-2">{notes.map((t) => <p key={t}>{t}</p>)}</div>}
      {n.hold === "locked" && <p className="text-[12.5px] text-ink-2">Locked past your plan&apos;s limit. <Link href="/premium" className="font-semibold text-ink underline underline-offset-2">See plans</Link></p>}
      {(n.sample || madeInPreview) && <p className="text-[12.5px] text-ink-2 leading-[1.5]">{madeInPreview ? "Made in the preview run: nothing was made or charged." : "A sample of how Pantara AI's bricks sit on the map."}</p>}
      {x?.result && (
        <section aria-label="What got done" className="grid gap-2">
          <div className="flex items-center gap-2">
            <h4 className="text-[13px] font-semibold text-ink">What got done</h4>
            <button type="button" aria-expanded={showing} onClick={() => setShut(showing ? n.id : null)} className="ml-auto text-[12.5px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2 cursor-pointer">{showing ? "Hide" : "Show"}</button>
          </div>
          {showing && <WorkResult workId={x.result.workId} title={n.title} tall={300} />}
        </section>
      )}
      {done && parallel && <div className="flex items-center gap-2 flex-wrap"><Soon label="Merge" icon={MERGE_ICON} /></div>}
      <Checks checks={x?.checks} />
      {(way || onMove) && (
        <div className="grid gap-2">
          {way && <Link href={way.href} className={primary}>{way.word}</Link>}
          {onMove && <button type="button" onClick={onMove} className={quiet}>
            <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 1.5v13M1.5 8h13M8 1.5 6 3.5M8 1.5l2 2M8 14.5l-2-2M8 14.5l2-2M1.5 8l2-2M1.5 8l2 2M14.5 8l-2-2M14.5 8l-2 2" /></svg>Move it
          </button>}
        </div>
      )}
      {slot && <div className="grid gap-3 pt-3.5 border-t border-line">{slot}</div>}
    </section>
  );
}
