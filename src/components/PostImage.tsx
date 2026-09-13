import * as React from "react";

/* A picture on a post where no file was attached: drawn from the post's own
   code, so it is the same image every time and says nothing it cannot support.
   Bands, a horizon and a form — enough to look at, honest about being a figure
   rather than a photograph. */

function h32(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const r3 = (v: number) => Number(v.toFixed(3));

export function PostImage({ seed, hue, height = 190 }: { seed: string; hue: { solid: string; room: string; deep: string }; height?: number }) {
  const n = h32(seed);
  const bands = 5 + (n % 4);
  const skew = ((n >> 5) % 30) - 15;
  const horizon = 34 + ((n >> 9) % 32);
  const orb = 16 + ((n >> 13) % 14);
  const ox = 22 + ((n >> 17) % 56);
  const id = `pi${n.toString(36)}`;
  return (
    <span style={{ display: "block", borderRadius: 14, overflow: "hidden", height, background: hue.room }}>
      <svg viewBox="0 0 300 190" preserveAspectRatio="xMidYMid slice" style={{ display: "block", width: "100%", height: "100%" }} aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor={hue.solid} stopOpacity="0.92" />
            <stop offset="100%" stopColor={hue.deep} stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id={`${id}o`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <rect width="300" height="190" fill={`url(#${id})`} />
        {Array.from({ length: bands }, (_, i) => (
          <rect key={i} x={-40} y={r3(horizon + i * (150 / bands))} width={380} height={r3(150 / bands / 2.4)}
            fill="#ffffff" opacity={r3(0.05 + (i % 3) * 0.035)}
            transform={`rotate(${r3(skew / 3)} 150 95)`} />
        ))}
        <circle cx={r3(ox * 3)} cy={r3(horizon + 12)} r={orb} fill={`url(#${id}o)`} opacity="0.9" />
        <rect x={r3(ox * 3 - orb * 2.2)} y={r3(horizon + 12 + orb * 1.5)} width={r3(orb * 4.4)} height="2" fill="#ffffff" opacity="0.34" />
      </svg>
    </span>
  );
}
