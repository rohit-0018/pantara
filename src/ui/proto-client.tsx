"use client";
// Client pieces of the prototype kit (src/ui/proto.tsx): the live clock and the pointer-lit room. Everything else is server-rendered.
import { useEffect, useRef, useState } from "react";

function parts(ms: number) { const s = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }; }
const pad = (n: number) => String(n).padStart(2, "0");

/** A deadline as a running clock: right before any script runs (the fallback sentence), live once it does, still under reduced motion. */
export function Countdown({ at, fallback, verb = "over", className }: { at: string | number | Date; fallback: string; verb?: string; className?: string }) {
  const [text, setText] = useState<string | null>(null);
  const last = useRef(-1);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const target = new Date(at).getTime();
    const tick = () => {
      const now = Date.now(); const whole = Math.floor(now / 1000);
      if (whole === last.current) return; last.current = whole;
      const left = target - now; const p = parts(Math.abs(left));
      const body = p.d > 0 ? `${p.d}d ${pad(p.h)}:${pad(p.m)}:${pad(p.s)}` : `${pad(p.h)}:${pad(p.m)}:${pad(p.s)}`;
      setText(left < 0 ? `${body} ${verb}` : `${body} left`);
    };
    tick(); const id = setInterval(tick, 250); return () => clearInterval(id);
  }, [at, verb]);
  return <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>{text ?? fallback}</span>;
}

/** The dark room answers the pointer with a soft light; nothing happens without a pointer or under reduced motion. */
export function Lit({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`); el.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
  };
  return <div ref={ref} onMouseMove={onMove} className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
    {/* the prototype's light: warm, and lit at rest (50% 30%) so the room glows before any pointer arrives */}
    <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(460px circle at var(--mx, 50%) var(--my, 30%), rgba(255,120,80,0.24), transparent 64%)" }} />
    <div style={{ position: "relative" }}>{children}</div>
  </div>;
}
