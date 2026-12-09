// The small pieces SEO & GEO draws everywhere: the score ring, a scan's state, a market chip, the Sample tag, and the page's own motion.
// No hooks, so the server parts and the client parts both draw them.
import type { CSSProperties } from "react";
import { stateWord } from "@/ui/labels";
import { SEO_HUE, scanHue } from "./hue";
import { Reveal } from "@/ui/motion";

/** Passes in the SEO teal; what is missing tints the track toward the crimson that "needs a fix" wears. It sweeps round once it is seen
 *  (ui/motion Reveal replay holds its draw until then), not as it mounts under the split or below the fold. */
export function Ring({ value, size = 64, stroke = 7, label }: { value: number | null; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = value === null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <Reveal as="span" replay className="inline-flex shrink-0"><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? (value === null ? "No score" : `Score ${value} of 100`)} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: "color-mix(in srgb, var(--color-disputed) 32%, var(--color-line))" }} />
      {v > 0 && (
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} className="seo-ring" style={{ stroke: SEO_HUE.solid, "--c": `${c}` } as CSSProperties} />
      )}
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="font-display" style={{ fontSize: size * 0.32, fontWeight: 800, fill: "var(--color-ink)", letterSpacing: "-0.03em" }}>{value ?? "?"}</text>
    </svg></Reveal>
  );
}

export function StateChip({ state }: { state: string }) {
  const h = scanHue(state);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full h-6 px-2.5 text-[11.5px] font-semibold whitespace-nowrap" style={{ background: h.room, color: h.deep }}>
      <span aria-hidden className={`w-[3px] h-[10px] rounded-[2px] ${state === "running" || state === "queued" ? "seo-pulse" : ""}`} style={{ background: h.solid }} />
      {stateWord("scan", state)}
    </span>
  );
}

export function MarketChip({ name, lang }: { name: string; lang?: string | null }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full h-6 px-2.5 bg-sunk text-[11.5px] font-semibold text-ink-2 whitespace-nowrap">
      {name}{lang && <span className="text-[12px] text-ink-3">{lang}</span>}
    </span>
  );
}

/** Marks what the screen shows before the backend has it (Kirill's review: approve the look first). */
export function SampleTag({ what = "not saved or computed yet" }: { what?: string }) {
  return (
    <span title={`A sample: ${what}`} className="inline-flex items-center h-[18px] px-1.5 rounded-full text-[11.5px] font-semibold text-ink-2 outline-1 outline-dashed -outline-offset-1 outline-ink-3 whitespace-nowrap">
      Sample<span className="sr-only">: {what}</span>
    </span>
  );
}

/** A count with its tinted ground: the head's figures and a card's totals. */
export function Tally({ hue, children }: { hue: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full h-8 px-3 text-[13px] text-ink-2 whitespace-nowrap" style={{ background: `color-mix(in srgb, ${hue} 14%, var(--color-surface))` }}>
      <span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: hue }} />
      <span>{children}</span>
    </span>
  );
}

/* The page's motion, on the house ease: the ring draws once, a step slides in, the live step breathes, a tick draws. All still under
   reduced motion (and the global clamp in globals.css stills them anyway). Hoisted and kept once by React (href + precedence). */
const CSS = `
@keyframes seo-ring { from { stroke-dasharray: 0 var(--c); } }
.seo-ring { animation: seo-ring .9s cubic-bezier(.16,1,.3,1) both; }
@keyframes seo-step { from { transform: translateX(14px); } }
.seo-step { animation: seo-step .32s cubic-bezier(.16,1,.3,1) both; }
@keyframes seo-open { from { transform: translateY(-6px); } }
.seo-open { animation: seo-open .34s cubic-bezier(.16,1,.3,1) both; }
@keyframes seo-pulse { 0%, 100% { opacity: 1; transform: scaleY(1); } 50% { opacity: .45; transform: scaleY(.6); } }
.seo-pulse { animation: seo-pulse 1.3s cubic-bezier(.16,1,.3,1) infinite; }
@keyframes seo-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(.8); } }
.seo-breathe { animation: seo-breathe 1.4s cubic-bezier(.16,1,.3,1) infinite; }
@keyframes seo-tick { from { stroke-dashoffset: 16; } to { stroke-dashoffset: 0; } }
.seo-tick { stroke-dasharray: 16; animation: seo-tick .4s cubic-bezier(.16,1,.3,1) both; }
.seo-bar { transition: width .7s cubic-bezier(.16,1,.3,1); }
.seo-chev { transition: transform .26s cubic-bezier(.16,1,.3,1); }
[aria-expanded="true"] .seo-chev { transform: rotate(180deg); }
@media (prefers-reduced-motion: reduce) {
  .seo-ring, .seo-step, .seo-open, .seo-pulse, .seo-breathe, .seo-tick { animation: none !important; }
  .seo-bar, .seo-chev { transition: none !important; }
}`;
export function SeoMotion() {
  return <style href="seo-motion" precedence="default">{CSS}</style>;
}
