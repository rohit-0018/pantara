"use client";
// The prototype's close (legacy TheClose): the newest settled jobs, each replayed as the beats it really was — the holder hands it over,
// the poster accepts, both marks seal, the money is paid. Every beat is a real column; the hours between the two ticks are the real gap.
// At rest it is finished, not empty: the served markup is the first close with both ticks landed, so no script and reduced motion show the truth.
import { Approx } from "@/ui/Approx";
import { useEffect, useState } from "react";
import Link from "next/link";
import { compact } from "./proto";

export type Close = { code: string; title: string; hue: string; price: string; currency: string; paid: boolean; hoursToTick: number | null; holder: { name: string; handle: string }; poster: { name: string; handle: string } };

const BEATS = ["handed", "accepted", "sealed", "paid"] as const;
const PER_BEAT = 1100;
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
const Check = ({ s = 9 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 10 10" aria-hidden><path d="M2 5.2l2 2L8 3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const pop = (on: boolean): React.CSSProperties => ({ transform: on ? "scale(1)" : "scale(0.3)", opacity: on ? 1 : 0, transition: "transform .35s cubic-bezier(.2,.9,.3,1.3), opacity .2s" });

function Party({ who, role, on }: { who: { name: string; handle: string }; role: string; on: boolean }) {
  return (
    <span className="cl-party" data-on={on ? "true" : "false"}>
      <Link href={`/record/${who.handle}`} className="cl-face" aria-label={`${who.name}, ${role}`}>
        <span aria-hidden className="grid place-items-center w-[30px] h-[30px] rounded-full bg-oline text-oink text-[11px] font-bold">{initials(who.name)}</span>
        <span className="cl-tick" style={pop(on)}><Check /></span>
      </Link>
      <span className="cl-role">{role}</span>
    </span>
  );
}

export function TheClose({ rows }: { rows: Close[] }) {
  const [i, setI] = useState(0);
  const [beat, setBeat] = useState<number>(BEATS.length - 1);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (rows.length === 0 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (held) return;
      setBeat((b) => { if (b + 1 < BEATS.length) return b + 1; setI((k) => (k + 1) % rows.length); return 0; });
    }, PER_BEAT);
    return () => clearInterval(id);
  }, [rows.length, held]);
  const c = rows[i];
  if (!c) return null;
  const done = (b: (typeof BEATS)[number]) => BEATS.indexOf(b) <= beat;
  const m = compact(c.price, c.currency, false, true);
  return (
    <div className="cl" style={{ ["--cl-hue" as string]: c.hue }}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocusCapture={() => setHeld(true)} onBlurCapture={() => setHeld(false)}>
      <span className="cl-eyebrow"><span aria-hidden className="cl-dot" />The last {rows.length}, from the record</span>
      <div className="cl-body" key={c.code}>
        <div className="cl-what">
          <Link href={`/jobs/${c.code}`} className="cl-code">{c.code}</Link>
          <span className="cl-title">{c.title}</span>
        </div>
        <div className="cl-pair">
          <Party who={c.holder} role="handed it over" on={done("handed")} />
          <div className="cl-seal" aria-hidden>
            <span className="cl-rule" style={{ transform: done("sealed") ? "scaleX(1)" : "scaleX(0.001)", transformOrigin: "left center", transition: "transform .45s cubic-bezier(.2,.8,.2,1)" }} />
            <span className="cl-mark" style={pop(done("sealed"))}><Check s={14} /></span>
          </div>
          <Party who={c.poster} role="accepted it" on={done("accepted")} />
        </div>
        <div className="cl-out">
          {c.hoursToTick !== null && (
            <span className="cl-gap"><b>{c.hoursToTick}</b><i>{c.hoursToTick === 1 ? "hour between the two ticks" : "hours between the two ticks"}</i></span>
          )}
          <span className="cl-money">
            <span className="display text-[32px] tracking-[-0.03em]">{m.symbol}{m.figure}<span className="text-[24px]">{m.unit}</span></span><Approx minor={c.price} currency={c.currency} style={{ fontSize: 13, fontWeight: 600, color: "var(--color-ink-3)" }} />
            {/* paid, or both ticked and the payment still due: Pantara holds no money, so it never says "in escrow" */}
            <i data-paid={c.paid && done("paid") ? "true" : "false"}>
              {c.paid && done("paid") ? <span className="cl-lock"><Check /></span> : null}
              {c.paid ? (done("paid") ? "paid" : "both ticked") : "both ticked, payment due"}
            </i>
          </span>
        </div>
      </div>
    </div>
  );
}
