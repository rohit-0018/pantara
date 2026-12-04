"use client";
// The poster's name answers a resting pointer: a line draws in under it (wire-depth.css), and after a beat a small card opens with the
// company's mark, its badges, its record in figures, who wrote the post and where, and the quick doors: Follow, Message, the record.
// 2026-12-04 (Kirill: "I really do like the hover feature inside the Wire, just maybe key info, trust score, followers, mutuals, think about
// what else could be key"): one card, no box inside it; the figures in one row; Follow and Message in equal halves, the record under them.
// Keyboard: focusing the name opens it too, the down arrow steps into it, Escape or leaving both shuts it. A touch never opens it (a tap is
// the link). Followers and mutuals are not in what the Wire reads for a post, so the card asks /api/peek for them once it opens.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/ui/prim";
import { createPortal } from "react-dom";
import { Faced } from "@/ui/FaceName";
import { FollowToggle } from "./FollowToggle";
import { Monogram } from "./Monogram";
import { BadgeMarks, type Badges } from "./Badges";
import "./wire-depth.css";

export type Author = { /** the company, for the card's followers and mutuals, read when it opens */ companyId?: string; name: string; handle: string; face: string | null; badges: Badges; score: number | null; delivered: number; demo: boolean;
  /** the person who wrote the post, by name: the post carries no more of them */ person?: string | null;
  /** the field the post was written in, when it named one */ field?: { name: string; room: string | null; deep: string | null } | null };
/** What the reader can do from the card: follow the company (whether they already do, and whether they may), write to it. */
export type PeekDoors = { companyId: string; followed: boolean; gate: { ok: true } | { ok: false; why: string } } | null;

const W = 340;
const OPEN_MS = 420; // long enough that a pointer passing over a name on its way down the feed opens nothing
const SHUT_MS = 180; // short enough to cross the gap between the name and its card

export function AuthorPeek({ a, doors = null, children }: { a: Author; /** null: a stranger or the company's own post, no Follow or Message */ doors?: PeekDoors; children: React.ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLDivElement>(null);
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
    // under the name, or over it when the screen has too little room left below
    setAt(window.innerHeight - r.bottom < 260 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  };
  // the card is the name's child in React's tree, so moving onto it is not leaving the name: these two cover both
  const enter = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") return; clearTimeout(timer.current); if (!at) timer.current = setTimeout(place, OPEN_MS); };
  const leave = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") return; clearTimeout(timer.current); timer.current = setTimeout(() => setAt(null), SHUT_MS); };
  const press = (e: React.PointerEvent) => { if (anchor.current?.contains(e.target as Node)) { clearTimeout(timer.current); setAt(null); } };
  // the keyboard: the name's link focused by a key opens the card at once; focus leaving both the name and the card shuts it (React carries
  // focus events up through the portal, so moving into the card is not leaving)
  const focus = (e: React.FocusEvent) => { if (!at && anchor.current?.contains(e.target as Node) && (e.target as HTMLElement).matches(":focus-visible")) place(); };
  const blur = (e: React.FocusEvent) => { const to = e.relatedTarget as Node | null; if (to && (anchor.current?.contains(to) || card.current?.contains(to))) return; setAt(null); };
  const key = (e: React.KeyboardEvent) => { if (e.key === "ArrowDown" && at && anchor.current?.contains(e.target as Node)) { e.preventDefault(); card.current?.querySelector<HTMLElement>("a, button")?.focus(); } };

  return (
    <span ref={anchor} className="wire-author inline-flex min-w-0" onPointerEnter={enter} onPointerLeave={leave} onPointerDown={press} onFocus={focus} onBlur={blur} onKeyDown={key}>
      {children}
      {at && createPortal(
        <div ref={card} role="group" aria-label={`About ${a.name}`} style={{ ...at, width: W }} className={`wire-peek fixed z-[60] max-w-[calc(100vw-16px)] rounded-[22px] bg-surface border border-line shadow-[var(--lift-pop)] ${at.bottom !== undefined ? "origin-bottom-left" : "origin-top-left"}`}>
          <Card a={a} doors={doors} />
        </div>,
        document.body,
      )}
    </span>
  );
}

const ARROW = <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="peek-arrow"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/** One figure of the record in the card's row: the number, its name under it. */
function Fig({ n, k }: { n: React.ReactNode; k: string }) {
  return (
    <span className="grid gap-0.5 min-w-0">
      <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em] text-ink tabular-nums">{n}</span>
      <span className="text-[11.5px] font-semibold text-ink-3">{k}</span>
    </span>
  );
}

/** What the card adds once it opens (/api/peek): followers, and the companies the reader's and this one have both worked with. */
type Social = { followers: number; mutuals: { count: number; names: string[] } | null };
function useSocial(companyId?: string) {
  const [s, setS] = useState<Social | null>(null);
  useEffect(() => {
    if (!companyId) return;
    let live = true;
    fetch(`/api/peek?c=${companyId}`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (live && d?.ok) setS({ followers: d.followers, mutuals: d.mutuals }); }).catch(() => {});
    return () => { live = false; };
  }, [companyId]);
  return s;
}
/** "You both worked with North and 5 more", as the record says it, or nothing when there are none. */
const mutualLine = (m: { count: number; names: string[] }) => {
  const rest = m.count - m.names.length;
  return m.names.length ? `${m.names.join(" and ")}${rest > 0 ? ` and ${rest} more` : ""}` : `${m.count} ${m.count === 1 ? "company" : "companies"}`;
};

function Card({ a, doors }: { a: Author; doors: PeekDoors }) {
  // the person who wrote the post is not named here (the owner 2026-12-04: "what do you mean written by"): followers and mutuals are
  const social = useSocial(a.companyId);
  return (
    <div className="grid gap-3.5 p-4">
      {/* who: the company's mark and name (a door to its record), its badges as the small marks beside the name, as on the post's row
          (the owner 2026-12-04: "just use the icon next to the name, instead of the full House tag") */}
      <Link href={`/record/${a.handle}`} className="peek-who flex items-center gap-3 min-w-0 rounded-[14px] -m-1 p-1">
        <Monogram name={a.name} size={44} />
        <span className="grid gap-0.5 min-w-0">
          <span className="flex items-center gap-1 min-w-0"><span className="font-display font-[800] text-[16px] leading-[1.15] tracking-[-0.02em] text-ink truncate"><Faced face={a.face}>{a.name}</Faced></span><BadgeMarks b={a.badges} /></span>
          <span className="text-[12.5px] text-ink-3 truncate">@{a.handle}</span>
        </span>
      </Link>
      {/* the record in one row, divided by a hairline: no boxes inside the card */}
      <span className="grid grid-cols-3 divide-x divide-line border-y border-line py-3 [&>*]:px-3 [&>*:first-child]:pl-0 [&>*:last-child]:pr-0">
        <Fig n={social ? social.followers.toLocaleString("en-GB") : "…"} k={social?.followers === 1 ? "Follower" : "Followers"} />
        <Fig n={a.delivered} k="Delivered" />
        <Fig n={a.score ?? "Private"} k="Trust Score" />
      </span>
      {(social?.mutuals?.count || a.field) ? (
        <span className="grid gap-1.5 text-[12.5px] text-ink-2">
          {social?.mutuals && social.mutuals.count > 0 && <span>You both worked with <b className="font-semibold text-ink">{mutualLine(social.mutuals)}</b></span>}
          {a.field && <span>Posted in <b className="font-semibold text-ink">{a.field.name}</b></span>}
        </span>
      ) : null}
      {/* the doors: Follow and Message side by side, half the card each (the owner 2026-12-04: "both buttons take half width"), the record
          on its own line under them; Message is the platform's own outline button, its hover the same as every other ("use consistent design") */}
      <span className="grid gap-2.5 pt-0.5">
        {doors && (
          <span className="peek-doors grid grid-cols-2 gap-2">
            <FollowToggle on={doors.followed} topic={`company:${doors.companyId}`} name={a.name} gate={doors.gate} />
            <ButtonLink href={`/inbox?with=${a.handle}`} tone="line" size="sm" className="w-full">Message</ButtonLink>
          </span>
        )}
        <Link href={`/record/${a.handle}`} className="peek-open justify-self-end">Open the record{ARROW}</Link>
      </span>
    </div>
  );
}
