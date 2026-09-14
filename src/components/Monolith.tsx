"use client";
import * as React from "react";

/* THE MONOLITH — the hyperrealist register, built in code.
   Research: Lusion (refero style 15c1f822) frames 3D abstract forms — interlocking
   shapes in white, black and a vivid blue — inside a rounded media frame on a dark
   ground, contained rather than full-bleed, as the hero's single centrepiece. OHZI
   (7524da9c) floats an emissive form like a digital monolith behind centred type on
   a near-black void, with a faint blue atmospheric glow. Active Theory (9d795615)
   adds the last two details: glossy refractive edges, and tiny particle sparks with
   a faint bloom rather than shadow.

   No bitmap is available and none may be faked badly, so the forms are the
   product's own bricks — the mark's rounded squares — rendered in perspective with
   specular gradients, a bloom, and a slow drift. The subject is right: this
   platform is work placed on a grid, so the object floating in the void is that
   grid, mid-assembly. */

type Brick = { x: number; y: number; z: number; s: number; tint: number; spin: number };

/* Deterministic: the same scene on the server and the client, and the same scene
   every time somebody arrives.

   Every coordinate is ROUNDED. Math.cos and Math.sin are not guaranteed to agree
   in the last bit between the Node build that renders this on the server and the
   V8 in the browser that hydrates it, and React stringifies the whole float — so
   an unrounded trig result is a hydration mismatch waiting to happen. Three
   decimal places is far finer than a 100-unit viewBox can show. */
const r3 = (v: number) => Number(v.toFixed(3));
function scene(n: number): Brick[] {
  const out: Brick[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + i * 0.37;
    const r = 26 + ((i * 53) % 40);
    out.push({
      x: r3(50 + Math.cos(a) * r * 0.9),
      y: r3(50 + Math.sin(a) * r * 0.52),
      z: (i % 5) / 4,
      s: 9 + ((i * 29) % 12),
      tint: i % 4 === 0 ? 2 : i % 2 === 0 ? 1 : 0,
      spin: ((i * 47) % 40) - 20,
    });
  }
  return out.sort((a, b) => a.z - b.z);
}

export function Monolith({
  size = 520, count = 14, assembled = true, className, form = 0,
}: {
  size?: number; count?: number; assembled?: boolean; className?: string;
  /* 0 = the scattered field · 1 = converged into the mark's own 2×2 grid.
     The assembly, scroll-driven, is the front face's one mechanism. */
  form?: number;
}) {
  const bricks = React.useMemo(() => scene(count), [count]);
  /* Deterministic id: useId depends on tree position, which is not stable
     across a server render and a hydration inside a conditional wrapper. */
  const id = `mono${size}x${count}${assembled ? "a" : "s"}`;

  return (
    <div {...(className ? { className } : {})} style={{ position: "relative", width: "100%", maxWidth: `${size}px`, aspectRatio: "1 / 1" }}>
      <svg viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%" }} aria-hidden>
        <defs>
          {/* the specular ramp: white shoulder into the face colour, Lusion's
              interlocking white-black-blue reading */}
          <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="42%" stopColor="#cdd3ff" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#1a2ffb" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="46%" stopColor="#ffb9a8" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ff4d2e" stopOpacity="0.62" />
          </linearGradient>
          {/* A face must always BE a face. This ramp used to end at 0.1, which
              on a dark ground at this scale is nothing — leaving a bare outlined
              rectangle with no body, which is exactly the invisible square. */}
          <linearGradient id={`${id}-c`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="58%" stopColor="#c9cff0" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#8f93c8" stopOpacity="0.34" />
          </linearGradient>
          <radialGradient id={`${id}-bloom`} cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#4a5bff" stopOpacity="0.42" />
            <stop offset="52%" stopColor="#2a1f5c" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <filter id={`${id}-soft`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>

        {/* the atmospheric glow — bloom, never a shadow */}
        <rect width="100" height="100" fill={`url(#${id}-bloom)`} />

        {/* the far field: sparks. CSS, so the served mark-up and the hydrated one
            are identical and nothing is invisible before JavaScript runs. */}
        {Array.from({ length: 26 }, (_, i) => {
          const a = (i / 26) * Math.PI * 2 + 0.7;
          const r = 30 + ((i * 17) % 22);
          return (
            <circle key={`s${i}`} r={0.28 + (i % 3) * 0.14} className="mono-spark"
              cx={r3(50 + Math.cos(a) * r)} cy={r3(50 + Math.sin(a) * r * 0.62)}
              fill="#ffffff" opacity={0.3}
              style={{ ["--d" as string]: `${r3(3.4 + (i % 5) * 0.5)}s`, animationDelay: `${r3(i * 0.11)}s` }}
            />
          );
        })}

        {/* the forms */}
        <g>
          {bricks.map((b, i) => {
            const fill = b.tint === 2 ? `url(#${id}-b)` : b.tint === 1 ? `url(#${id}-a)` : `url(#${id}-c)`;
            const depth = 0.42 + b.z * 0.58;
            /* Where this brick sits when the mark is fully formed: four slots,
               and everything beyond the fourth folds in behind them. */
            const slot = i % 4;
            const gx = 50 + (slot % 2 ? 11 : -11);
            const gy = 50 + (slot > 1 ? 11 : -11);
            const k = Math.max(0, Math.min(1, form));
            const sx = assembled ? b.x : 50;
            const sy = assembled ? b.y : 50;
            const tx = r3(sx + (gx - sx) * k);
            const ty = r3(sy + (gy - sy) * k);
            const rot = r3((assembled ? b.spin * 0.35 : 0) * (1 - k));
            return (
              /* Position is a plain SVG transform, identical on the server and in
                 the browser. The drift is CSS on an inner group, so the scene is
                 complete at rest and the motion sits on top of it. */
              <g key={i} transform={`translate(${tx} ${ty}) rotate(${rot})`}
                opacity={r3(i < 4 ? depth + (1 - depth) * Math.max(0, Math.min(1, form)) : depth * (1 - Math.max(0, Math.min(1, form)) * 0.92))}
                style={{ transition: form ? "none" : "transform 900ms cubic-bezier(.16,1,.3,1)" }}>
                <g className="mono-float" style={{ ["--dy" as string]: `${r3(-1.6 - b.z * 1.4)}`, ["--d" as string]: `${r3(5.5 + b.z * 2.4)}s`, animationDelay: `${r3(i * 0.18)}s` }}>
                  <rect x={-b.s / 2} y={-b.s / 2} width={b.s} height={b.s} rx={b.s * 0.28} fill={fill}
                    filter={b.z < 0.3 ? `url(#${id}-soft)` : "none"} />
                  {/* the refractive edge */}
                  <rect x={-b.s / 2} y={-b.s / 2} width={b.s} height={b.s} rx={b.s * 0.28} fill="none"
                    stroke="#ffffff" strokeOpacity={r3(0.1 + b.z * 0.22)} strokeWidth={0.3} />
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
