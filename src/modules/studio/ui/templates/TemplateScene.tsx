// The scene on a template card's head: one small animated drawing per kind of business (scene.ts picks it), in the field's colour and
// white on the field's deep ground, so it reads the same in either theme. Placeholders by design (Kirill: "use placeholder animations
// where necessary") until the final art arrives; the motions are classes in globals.css (§ Template scenes) and reduced motion stills
// them. The drawing sits right of centre, clear of the Pantara badge at the top left.
import { useEffect, useId, useRef } from "react";
import type { SceneKind } from "./scene";

const W = "#fff";
type P = { c: string; /** unique per card, for the clip paths and the dot pattern (several cards share a page) */ id: string };
const d = (n: number) => ({ "--d": `${n}ms` }) as React.CSSProperties; // a part's turn in its loop

function Steam({ x, y }: { x: number; y: number }) {
  return <>{[0, 1, 2].map((k) => <path key={k} className="ts-rise" style={d(k * 600)} d={`M${x + k * 12} ${y}c-5-5 5-9 0-16`} fill="none" stroke={W} strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />)}</>;
}

const SCENES: Record<SceneKind, (p: P) => React.ReactNode> = {
  cafe: ({ c }) => <>
    <ellipse cx="236" cy="96" rx="46" ry="6" fill={W} opacity=".35" />
    <path d="M206 52h60v20a20 20 0 0 1-20 20h-20a20 20 0 0 1-20-20z" fill={W} />
    <path d="M266 58h5a9 9 0 0 1 0 18h-5" fill="none" stroke={W} strokeWidth="5" />
    <ellipse cx="236" cy="52" rx="30" ry="4.5" fill={c} />
    <Steam x={224} y={42} />
  </>,
  restaurant: ({ c }) => <>
    <rect x="182" y="86" width="108" height="6" rx="3" fill={W} opacity=".45" />
    <g className="ts-lift"><path d="M196 86a40 34 0 0 1 80 0z" fill={W} /><circle cx="236" cy="49" r="5" fill={W} /><path d="M206 80a30 26 0 0 1 20-22" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" /></g>
    <path d="M166 50v40M161 50v12a5 5 0 0 0 10 0V50" fill="none" stroke={W} strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />
    <path d="M306 50c6 6 6 18 0 22v18" fill="none" stroke={W} strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />
    <Steam x={224} y={36} />
  </>,
  meme: ({ c }) => <>
    <g className="ts-bob"><circle cx="238" cy="58" r="32" fill={c} stroke={W} strokeWidth="4" />
      <path d="M220 46l4-14 10 10M256 46l-4-14-10 10" fill={W} /><circle cx="229" cy="56" r="3.5" fill={W} /><circle cx="247" cy="56" r="3.5" fill={W} />
      <ellipse cx="238" cy="66" rx="6" ry="4" fill={W} /><path d="M232 74q6 5 12 0" fill="none" stroke={W} strokeWidth="2.5" strokeLinecap="round" /></g>
    {[[184, 34, 0], [292, 30, 500], [296, 84, 1000], [180, 82, 1500]].map(([x, y, t]) => <path key={x} className="ts-blink" style={d(t!)} d={`M${x} ${y! - 7}v14M${x! - 7} ${y}h14`} stroke={W} strokeWidth="3" strokeLinecap="round" />)}
  </>,
  fintech: ({ c }) => <>
    <rect x="262" y="30" width="40" height="66" rx="8" fill={W} opacity=".9" /><rect x="268" y="38" width="28" height="20" rx="3" fill={c} />
    {[0, 1, 2].map((k) => <path key={k} className="ts-blink" style={d(k * 250)} d={`M${250 - k * 7} ${50 - k * 4}a${10 + k * 7} ${10 + k * 7} 0 0 1 0 ${22 + k * 8}`} fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" />)}
    <g className="ts-slide"><rect x="160" y="44" width="76" height="48" rx="7" fill={c} stroke={W} strokeWidth="3" /><rect x="170" y="56" width="14" height="10" rx="2" fill={W} /><rect x="170" y="78" width="40" height="4" rx="2" fill={W} opacity=".7" /></g>
  </>,
  token: ({ c }) => <>
    {[0, 1, 2].map((k) => <circle key={k} className="ts-rise" style={d(k * 500)} cx={236 + (k - 1) * 14} cy="100" r="3" fill={W} opacity=".7" />)}
    <g className="ts-spin"><circle cx="236" cy="54" r="32" fill={c} stroke={W} strokeWidth="4" /><circle cx="236" cy="54" r="22" fill="none" stroke={W} strokeOpacity=".55" strokeWidth="2" /><path d="M236 40l10 14-10 14-10-14z" fill={W} /></g>
  </>,
  stable: ({ c }) => <>
    <path d="M236 30v62M214 96h44" stroke={W} strokeWidth="4" strokeLinecap="round" />
    <g className="ts-tilt"><path d="M186 44h100" stroke={W} strokeWidth="4" strokeLinecap="round" />
      <path d="M186 44l-12 22h24zM286 44l-12 22h24z" fill="none" stroke={W} strokeOpacity=".8" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="186" cy="60" r="11" fill={c} stroke={W} strokeWidth="3" /><circle cx="286" cy="60" r="11" fill={W} /></g>
  </>,
  exchange: ({ c }) => <>
    {[[174, 52, 30], [196, 40, 36], [218, 58, 22], [240, 34, 44], [262, 46, 30], [284, 28, 46]].map(([x, y, h], k) => <g key={x} className="ts-grow" style={d(k * 220)}>
      <path d={`M${x! + 7} ${y! - 8}v${h! + 16}`} stroke={W} strokeOpacity=".6" strokeWidth="2" /><rect x={x} y={y} width="14" height={h} rx="2" fill={k % 2 ? c : W} stroke={W} strokeWidth="2" /></g>)}
    <path className="ts-flow" d="M164 92 196 78 220 86 246 66 270 72 300 52" fill="none" stroke={W} strokeWidth="2.5" strokeDasharray="6 6" strokeLinecap="round" />
  </>,
  bridge: ({ c }) => <>
    <path d="M168 92V44M304 92V44" stroke={W} strokeWidth="6" strokeLinecap="round" /><path d="M156 80h160" stroke={W} strokeOpacity=".6" strokeWidth="4" />
    <path d="M168 46q68 50 136 0" fill="none" stroke={W} strokeOpacity=".5" strokeWidth="3" />
    <path className="ts-flow" d="M168 46q68 50 136 0" fill="none" stroke={c} strokeWidth="6" strokeDasharray="4 14" strokeLinecap="round" />
  </>,
  app: ({ c, id }) => <>
    <rect x="206" y="12" width="60" height="96" rx="12" fill="none" stroke={W} strokeWidth="4" />
    <clipPath id={`${id}-phone`}><rect x="212" y="20" width="48" height="80" rx="6" /></clipPath>
    <g clipPath={`url(#${id}-phone)`}><g className="ts-feed">{[0, 1, 2, 3].map((k) => <rect key={k} x="216" y={24 + k * 26} width="40" height="20" rx="4" fill={k % 2 ? W : c} opacity={k % 2 ? 0.85 : 1} />)}</g></g>
    <circle className="ts-blink" cx="290" cy="40" r="6" fill={c} stroke={W} strokeWidth="2.5" />
  </>,
  legal: ({ c }) => <>
    <path d="M196 16h52l16 16v72h-68z" fill={W} /><path d="M248 16v16h16" fill="none" stroke={c} strokeOpacity=".5" strokeWidth="2" />
    {[0, 1, 2, 3].map((k) => <path key={k} className="ts-write" style={d(k * 350)} pathLength={1} d={`M206 ${44 + k * 12}h${k === 3 ? 28 : 46}`} stroke={c} strokeWidth="3.5" strokeLinecap="round" />)}
    <g className="ts-stamp"><circle cx="270" cy="86" r="17" fill={c} stroke={W} strokeWidth="3" /><path d="m262 86 6 6 11-12" fill="none" stroke={W} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></g>
  </>,
  vote: ({ c }) => <>
    <rect x="196" y="58" width="80" height="44" rx="5" fill={W} /><rect x="216" y="56" width="40" height="6" rx="3" fill={c} />
    <g className="ts-drop"><rect x="222" y="18" width="28" height="34" rx="3" fill={c} stroke={W} strokeWidth="3" /><path d="m229 35 5 5 9-10" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>
  </>,
  split: ({ c }) => <>
    <path d="M196 98V50l28-20 28 20v48z" fill={W} /><rect x="214" y="64" width="20" height="34" fill={c} />
    {[[270, 40, 0], [292, 60, 400], [272, 82, 800]].map(([x, y, t]) => <rect key={x! + y!} className="ts-bob" style={d(t!)} x={x} y={y} width="16" height="16" rx="3" fill={c} stroke={W} strokeWidth="2.5" />)}
  </>,
  build: ({ c, id }) => <>
    <circle cx="290" cy="30" r="12" fill={W} opacity=".85" />
    <rect x="170" y="56" width="124" height="44" rx="8" fill={W} opacity=".25" />
    <clipPath id={`${id}-pool`}><rect x="176" y="62" width="112" height="32" rx="5" /></clipPath>
    <g clipPath={`url(#${id}-pool)`}><rect x="176" y="62" width="112" height="32" fill={c} /><g className="ts-wave">{[0, 1, 2].map((k) => <path key={k} d={`M${156 + k * 80} 74q10-6 20 0t20 0 20 0 20 0`} fill="none" stroke={W} strokeOpacity=".7" strokeWidth="2.5" />)}{[0, 1, 2].map((k) => <path key={`b${k}`} d={`M${146 + k * 80} 84q10-6 20 0t20 0 20 0 20 0`} fill="none" stroke={W} strokeOpacity=".45" strokeWidth="2.5" />)}</g></g>
    <path d="M276 44v24M286 44v24M276 52h10M276 60h10" stroke={W} strokeWidth="2.5" strokeLinecap="round" />
  </>,
  rack: ({ c }) => <>
    {[0, 1, 2].map((k) => <g key={k}><rect x="196" y={20 + k * 28} width="84" height="22" rx="4" fill={W} opacity=".92" />
      <rect x="204" y={28 + k * 28} width="34" height="6" rx="3" fill={c} opacity=".5" />
      {[0, 1, 2].map((j) => <circle key={j} className="ts-blink" style={d((k * 3 + j) * 180)} cx={252 + j * 9} cy={31 + k * 28} r="3" fill={c} />)}</g>)}
  </>,
  code: ({ c }) => <>
    <path d="M196 34l-20 26 20 26M276 34l20 26-20 26" fill="none" stroke={W} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    {[0, 1, 2].map((k) => <path key={k} className="ts-write" style={d(k * 400)} pathLength={1} d={`M${210 + (k === 1 ? 10 : 0)} ${46 + k * 14}h${k === 1 ? 34 : 50}`} stroke={k === 1 ? c : W} strokeWidth="5" strokeLinecap="round" />)}
  </>,
  data: ({ c }) => <>
    <path d="M176 98h128" stroke={W} strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
    {[[186, 40], [210, 56], [234, 30], [258, 66], [282, 48]].map(([x, h], k) => <rect key={x} className="ts-grow" style={d(k * 200)} x={x} y={94 - h!} width="16" height={h} rx="3" fill={k === 2 ? c : W} />)}
  </>,
  report: ({ c }) => <>
    <rect x="186" y="22" width="62" height="80" rx="4" fill={W} opacity=".55" /><rect x="198" y="14" width="62" height="80" rx="4" fill={W} />
    {[0, 1, 2, 3].map((k) => <rect key={k} x="208" y={28 + k * 12} width={k === 3 ? 26 : 42} height="5" rx="2.5" fill={c} opacity=".55" />)}
    <g className="ts-bob"><circle cx="262" cy="70" r="16" fill="none" stroke={c} strokeWidth="5" /><circle cx="262" cy="70" r="16" fill="none" stroke={W} strokeWidth="2" /><path d="M274 82l14 14" stroke={W} strokeWidth="6" strokeLinecap="round" /></g>
  </>,
  shield: ({ c }) => <>
    <circle className="ts-sweep" cx="236" cy="58" r="44" fill="none" stroke={W} strokeOpacity=".35" strokeWidth="2" strokeDasharray="10 8" />
    <path d="M236 22l30 12v22c0 20-14 32-30 38-16-6-30-18-30-38V34z" fill={c} stroke={W} strokeWidth="4" strokeLinejoin="round" />
    <path className="ts-write" pathLength={1} d="m222 58 10 10 18-20" fill="none" stroke={W} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  alarm: ({ c }) => <>
    <circle className="ts-ping" cx="236" cy="58" r="34" fill="none" stroke={W} strokeWidth="3" />
    <path d="M236 22l30 12v22c0 20-14 32-30 38-16-6-30-18-30-38V34z" fill={c} stroke={W} strokeWidth="4" strokeLinejoin="round" />
    <path d="M236 42v20" stroke={W} strokeWidth="5" strokeLinecap="round" /><circle cx="236" cy="72" r="3.5" fill={W} />
  </>,
  capital: ({ c }) => <>
    {[[186, 3], [222, 5], [258, 7]].map(([x, n], k) => <g key={x} className="ts-grow" style={d(k * 260)}>{Array.from({ length: n! }, (_, j) => <ellipse key={j} cx={x! + 14} cy={96 - j * 8} rx="16" ry="5" fill={j === n! - 1 ? c : W} stroke={c} strokeWidth="1.5" />)}</g>)}
    <path className="ts-flow" d="M176 56 210 46 240 34 290 18" fill="none" stroke={W} strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" /><path d="M280 16h10v10" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  art: ({ c }) => <>
    <rect x="178" y="30" width="54" height="64" rx="4" fill={W} transform="rotate(-6 205 62)" />
    <rect x="186" y="38" width="38" height="40" fill={c} transform="rotate(-6 205 62)" />
    <g className="ts-bob"><rect x="238" y="22" width="54" height="64" rx="4" fill={W} /><circle cx="265" cy="48" r="13" fill={c} /><path d="M246 76l12-12 8 8 6-6 12 10z" fill={c} opacity=".7" /></g>
    <path className="ts-blink" d="M300 22v12M294 28h12" stroke={W} strokeWidth="3" strokeLinecap="round" />
  </>,
};

/** A scene loops only while it is on screen (globals: .ts-scene without data-on is paused): a page of looping drawings off screen
 *  kept the browser repainting for nothing, and a slow machine felt it. The dot grid is the box's own background, not part of the
 *  drawing, so a moving part does not repaint it. */
export function TemplateScene({ kind, solid, deep, fit = "xMidYMid slice" }: { kind: SceneKind; solid: string; deep: string; /** how the banner fills a frame of another shape (a card keeps its right side, where the drawing is) */ fit?: string }) {
  const id = `ts${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { el?.setAttribute("data-on", ""); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) el.setAttribute("data-on", ""); else el.removeAttribute("data-on"); });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 320 112" preserveAspectRatio={fit} className="ts-scene absolute inset-0 h-full w-full"
      style={{ backgroundColor: deep, backgroundImage: "radial-gradient(rgba(255,255,255,.09) 1.2px, transparent 1.4px)", backgroundSize: "14px 14px" }}>
      {SCENES[kind]({ c: solid, id })}
    </svg>
  );
}
