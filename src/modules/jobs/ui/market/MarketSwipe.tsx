"use client";
// Browse | Swipe (prototype · MarketSwipe): a way of reading the same list, not another list. Swipe deals the jobs the filters return one
// at a time; "Keep it" saves the job (the same act as Save for later), "Not for me" moves on. Keeping is not taking: that is decided on
// the job's own page. The wall stays server-drawn in the page; the switch only hides it, so with no script the wall is what you get.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveJobAction } from "@/app/_actions/jobs";
import { newOp } from "@/ui/ActForm";
import { OP_FIELD } from "@/core/op-field";
import { Faced } from "@/ui/FaceName";
import { themed } from "@/ui/themed";

export type SwipeCard = { id: string; code: string; title: string; field: string; fieldName: string; hue: { solid: string; room: string; deep: string }; price: string; due: string | null; poster: string; posterFace: string | null; brief: string | null; saved: boolean };

export function MarketSwipe({ cards, canSave }: { cards: SwipeCard[]; /** a member who may act: Keep saves; otherwise it is kept for this visit only */ canSave: boolean }) {
  const [mode, setMode] = useState<"browse" | "swipe">("browse");
  const [at, setAt] = useState(0);
  const [kept, setKept] = useState<SwipeCard[]>([]);
  const [said, setSaid] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const from = useRef<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    const wall = document.querySelector<HTMLElement>("[data-market-wall]");
    if (wall) wall.hidden = mode === "swipe";
    return () => { if (wall) wall.hidden = false; };
  }, [mode]);

  const card = cards[at];
  const next = () => { setDx(0); setAt((i) => i + 1); };
  const keep = () => {
    if (!card) return;
    setKept((k) => (k.some((x) => x.id === card.id) ? k : [...k, card]));
    if (!canSave || card.saved) { setSaid(card.saved ? `${card.code} was already saved.` : null); next(); return; }
    const d = new FormData(); d.set("jobId", card.id); d.set(OP_FIELD, newOp());
    start(async () => { const o = await saveJobAction(null, d); setSaid(o.ok ? `${card.code} saved: it waits under Saved.` : o.says); next(); if (o.ok) router.refresh(); });
  };
  const onKey = (e: React.KeyboardEvent) => { if (e.key === "ArrowLeft") { e.preventDefault(); next(); } if (e.key === "ArrowRight") { e.preventDefault(); keep(); } };
  const up = () => { if (from.current === null) return; from.current = null; setDragging(false); if (dx > 110) keep(); else if (dx < -110) next(); else setDx(0); };

  return (
    <div className="grid gap-4 min-w-0">
      <div role="group" aria-label="How you read this" className="inline-flex justify-self-start rounded-full bg-sunk p-[3px]">
        {(["browse", "swipe"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`rounded-full px-4 h-8 text-[13px] font-bold ${mode === m ? "bg-ink text-paper" : "text-ink-2"}`}>{m === "browse" ? "Browse" : "Swipe"}</button>
        ))}
      </div>
      {mode === "swipe" && (
        <div className="grid gap-4 justify-items-center min-w-0" onKeyDown={onKey}>
          {card ? (
            <>
              <span className="text-[12.5px] text-ink-3 font-mono">{cards.length - at} left</span>
              <div role="group" aria-label={`${card.code}: ${card.title}`} tabIndex={0}
                onPointerDown={(e) => { from.current = e.clientX; setDragging(true); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
                onPointerMove={(e) => { if (from.current !== null) setDx(e.clientX - from.current); }} onPointerUp={up} onPointerCancel={up}
                className="w-full max-w-[420px] rounded-[24px] bg-surface p-6 grid gap-4 touch-pan-y select-none cursor-grab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                style={{ transform: `translateX(${dx}px) rotate(${dx / 30}deg)`, transition: dragging ? undefined : "transform 200ms ease", boxShadow: `inset 5px 0 0 ${card.hue.solid}` }}>
                <div className="flex items-center gap-3">
                  <span className="grid place-items-center w-[34px] h-[34px] rounded-[9px] font-mono font-bold text-[15px]" style={{ background: themed(card.hue.room), color: themed(card.hue.deep) }}>{card.field}</span>
                  <span className="grid"><b className="text-[13px]" style={{ color: themed(card.hue.deep) }}>{card.fieldName}</b><i className="not-italic font-mono text-[11.5px] text-ink-3">{card.code}</i></span>
                </div>
                <p className="font-display font-[800] text-[22px] leading-[1.15] tracking-[-0.03em] [overflow-wrap:anywhere]">{card.title}</p>
                {card.brief && <p className="text-[13.5px] text-ink-2 line-clamp-4">{card.brief}</p>}
                <div className="flex items-end justify-between gap-3">
                  <span className="font-display font-[800] text-[26px] tracking-[-0.03em] leading-none">{card.price}</span>
                  <span className="text-[12px] text-ink-3 text-right">{card.due ?? "no deadline"}<br />by <Faced face={card.posterFace}>{card.poster}</Faced></span>
                </div>
                <Link href={`/jobs/${card.code}`} className="text-[13px] font-semibold underline justify-self-start" onPointerDown={(e) => e.stopPropagation()}>Read the criteria</Link>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={next} disabled={pending} className="rounded-full bg-sunk hover:bg-line px-5 h-11 text-[14px] font-semibold">Not for me</button>
                <button type="button" onClick={keep} disabled={pending} className="rounded-full bg-ink text-paper px-5 h-11 text-[14px] font-semibold">{pending ? "Keeping…" : "Keep it"}</button>
              </div>
              <p className="text-[12.5px] text-ink-3 text-center max-w-[52ch]">Keeping is not taking. {canSave ? "A job you keep is saved under Saved; you take it on its own page, with its criteria in front of you." : "Join as a member to save what you keep; for now it is kept for this visit only."}</p>
            </>
          ) : (
            <div className="grid gap-2 justify-items-center text-center py-8">
              <b className="font-display text-[20px]">That is every job here</b>
              <span className="text-[13px] text-ink-2">Change a filter to deal a different set, or go back to browsing.</span>
              <button type="button" onClick={() => setAt(0)} className="rounded-full bg-sunk hover:bg-line px-4 h-9 text-[13px] font-semibold mt-1">Start again</button>
            </div>
          )}
          <p aria-live="polite" className="text-[12.5px] text-ink-2 min-h-[1em]">{said}</p>
          {kept.length > 0 && (
            <p className="text-[13px] text-ink-2 text-center"><b>{kept.length} kept:</b> {kept.map((k, i) => <span key={k.id}>{i > 0 && ", "}<Link href={`/jobs/${k.code}`} className="underline font-mono">{k.code}</Link></span>)}{canSave && <> · <Link href="/market/saved" className="underline">All in Saved</Link></>}</p>
          )}
        </div>
      )}
    </div>
  );
}
