"use client";
// How full the model's memory is for the next turn, in every Studio chat (user 2026-11-29; client call 2026-11-24, 01:01:31: "can the user
// see it?"): a small ring by the composer, its share in words on hover and for screen readers, amber past 70% and red past 90%, with the
// way out said once it is nearly full. An estimate from context.ts (about four characters a token), the same sum the server sends.
import type { ContextMeter } from "../context";

const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

export function ContextRing({ meter }: { meter: ContextMeter }) {
  const p = Math.max(0.02, Math.min(1, meter.share));
  const pct = Math.round(meter.share * 100);
  const tone = meter.share >= 0.9 ? "text-disputed-deep" : meter.share >= 0.7 ? "text-[#b7791f]" : "text-ink-3";
  const said = `About ${pct}% of this model's memory used (${k(meter.used)} of ${k(meter.window)} tokens)${meter.earlier ? `; ${meter.earlier} older message${meter.earlier === 1 ? " is" : "s are"} kept as a short digest` : ""}.${meter.share >= 0.85 ? " Nearly full: start a new conversation to keep answers sharp." : ""}`;
  const r = 7, c = 2 * Math.PI * r;
  return (
    <span role="img" aria-label={said} title={said} className={`sc-ring inline-flex items-center gap-1 ${tone}`}>
      <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" className="-rotate-90">
        <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.25" />
        <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset 400ms ease" }} />
      </svg>
      {meter.share >= 0.7 && <span aria-hidden className="text-[11.5px] font-semibold tabular-nums">{pct}%</span>}
    </span>
  );
}
