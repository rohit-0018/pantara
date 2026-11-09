// The Vault Line's drawn metal: the pipe, the four stations (pay-in tray, vault door, open gate, bank) and their coin stacks. All aria-hidden art.
import { VAULT as V } from "./tones";
import "./vault-line.css";

export type Kind = "tray" | "vault" | "gate" | "bank";
export type Lamps = { buyer: boolean; seller: boolean; call: boolean };
const BOLTS = [0, 60, 120, 180, 240, 300];
const NOTCHES = Array.from({ length: 12 }, (_, i) => i * 30);

/** Gradients once per page; a 0×0 svg, not display:none, so every station can still paint with them. */
export function VaultDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <linearGradient id="mvl-steel-h" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="8"><stop offset="0" stopColor={V.steel1} /><stop offset="1" stopColor={V.steel0} /></linearGradient>
        <linearGradient id="mvl-steel-v" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="8" y2="0"><stop offset="0" stopColor={V.steel1} /><stop offset="1" stopColor={V.steel0} /></linearGradient>
        <radialGradient id="mvl-door" cx=".38" cy=".32" r=".8"><stop offset="0" stopColor="#8b929e" /><stop offset=".55" stopColor={V.steel1} /><stop offset="1" stopColor={V.steel0} /></radialGradient>
        <radialGradient id="mvl-glass" cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#ffffff" stopOpacity=".55" /><stop offset=".35" stopColor="#cfe0ff" stopOpacity=".12" /><stop offset="1" stopColor="#0b0c0f" stopOpacity=".35" /></radialGradient>
        <linearGradient id="mvl-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={V.steelHi} /><stop offset="1" stopColor="#7d8591" /></linearGradient>
      </defs>
    </svg>
  );
}

/** One run of pipe from this station to the next; gold where money has already travelled past it. */
export function Pipe({ gold, dir }: { gold: boolean; dir: "h" | "v" }) {
  const h = dir === "h";
  const run = h ? { x1: 0, y1: 4, x2: 100, y2: 4 } : { x1: 4, y1: 0, x2: 4, y2: 100 };
  const hi = h ? { x1: 0, y1: 1.5, x2: 100, y2: 1.5 } : { x1: 1.5, y1: 0, x2: 1.5, y2: 100 };
  return (
    <svg aria-hidden className="mvl-pipe" data-dir={dir} viewBox={h ? "0 0 100 8" : "0 0 8 100"} preserveAspectRatio="none">
      <line {...run} className="mvl-run" stroke={`url(#mvl-steel-${dir})`} strokeWidth="8" />
      <line {...hi} className="mvl-run" stroke="rgba(255,255,255,.28)" strokeWidth="1" />
      {gold && <line {...run} className="mvl-run mvl-gold" stroke={V.gold1} strokeWidth="3" />}
    </svg>
  );
}

function Lamp({ x, lit, call, n }: { x: number; lit: boolean; call: boolean; n: number }) {
  return (
    <g className="mvl-lamp" data-lit={lit || undefined} data-call={!lit && call ? "" : undefined} style={{ "--n": n } as React.CSSProperties}>
      <circle className="mvl-lamp-ring" cx={x} cy="74" r="5.5" fill="none" stroke={V.gold1} strokeWidth="1.2" />
      <circle className="mvl-lamp-core" cx={x} cy="74" r="3.6" fill={lit ? V.gold0 : V.lampOff} stroke={lit ? V.gold1 : "#22262d"} strokeWidth="1" />
    </g>
  );
}

/** The round door: steel, six bolts, a lock dial at locked; `seal` lays the dispute's wax band over the porthole. */
export function VaultDoor({ lamps, glass = false, seal = false }: { lamps?: Lamps; glass?: boolean; seal?: boolean }) {
  return (
    <span aria-hidden className="mvl-hinge">
    <svg viewBox="0 0 96 80" className="mvl-door">
      <circle cx="48" cy="36" r="31" fill="#1b1e24" />
      <circle cx="48" cy="36" r="29" fill="url(#mvl-door)" stroke="#0e1014" strokeWidth="1" />
      <circle cx="48" cy="36" r="22" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1" />
      {BOLTS.map((a) => <g key={a} transform={`rotate(${a} 48 36)`}><circle className="mvl-bolt" cx="48" cy="11" r="2.6" fill={V.bolt} stroke="#555c66" strokeWidth=".6" /></g>)}
      {glass && <circle cx="48" cy="36" r="16" fill="url(#mvl-glass)" stroke="#8b929e" strokeWidth="1.2" />}
      <g className="mvl-dial" data-seal={seal || undefined}>
        <circle cx="48" cy="36" r={glass ? 7 : 10} fill={seal ? "var(--color-disputed)" : V.steel0} stroke={seal ? V.wax : "#8b929e"} strokeWidth="1" />
        {NOTCHES.map((a) => <line key={a} transform={`rotate(${a} 48 36)`} x1="48" y1={glass ? 29.6 : 26.6} x2="48" y2={glass ? 31 : 28.4} stroke="rgba(255,255,255,.55)" strokeWidth=".7" />)}
        <line x1="48" y1="36" x2="48" y2={glass ? 30 : 27} stroke={V.gold0} strokeWidth="1.6" strokeLinecap="round" />
      </g>
      {seal && <g className="mvl-seal"><rect x="20" y="31" width="56" height="10" rx="2" fill={V.wax} transform="rotate(-28 48 36)" /><rect x="20" y="31" width="56" height="2" fill={V.waxHi} opacity=".7" transform="rotate(-28 48 36)" /><circle cx="61" cy="29" r="6" fill={V.waxHi} stroke={V.wax} strokeWidth="1.4" /></g>}
      {lamps && <><Lamp x={40} lit={lamps.buyer} call={lamps.call} n={0} /><Lamp x={56} lit={lamps.seller} call={lamps.call} n={1} /></>}
    </svg>
    <span className="mvl-sweep"><i /></span>
    </span>
  );
}

function Tray() {
  return (
    <svg viewBox="0 0 96 80" aria-hidden>
      <circle cx="48" cy="22" r="8" fill={V.gold1} stroke={V.gold2} strokeWidth="1" /><circle cx="46" cy="20" r="3.5" fill={V.gold0} opacity=".7" />
      <path d="M14 46 H82 L72 68 H24 Z" fill="url(#mvl-metal)" stroke="#0e1014" strokeWidth="1" />
      <rect x="32" y="44" width="32" height="5" rx="2.5" fill="#0b0c0f" />
      <path d="M24 68 H72" stroke="rgba(255,255,255,.35)" strokeWidth="1" />
    </svg>
  );
}

function Gate() {
  const bars = (x0: number, x1: number) => [0, 1, 2].map((k) => { const x = x0 + ((x1 - x0) * (k + 1)) / 4; return <line key={k} x1={x} y1="24" x2={x} y2="62" stroke="var(--color-verified-deep)" strokeWidth="1.4" />; });
  return (
    <svg viewBox="0 0 96 80" aria-hidden>
      <rect x="14" y="16" width="7" height="54" rx="2" fill="var(--color-verified)" stroke="var(--color-verified-deep)" />
      <rect x="75" y="16" width="7" height="54" rx="2" fill="var(--color-verified)" stroke="var(--color-verified-deep)" />
      <path d="M21 22 L40 16 L40 64 L21 66 Z" fill="color-mix(in srgb, var(--color-verified) 45%, transparent)" stroke="var(--color-verified)" strokeWidth="1.4" />
      <path d="M75 22 L56 16 L56 64 L75 66 Z" fill="color-mix(in srgb, var(--color-verified) 45%, transparent)" stroke="var(--color-verified)" strokeWidth="1.4" />
      <g>{bars(21, 40)}{bars(56, 75)}</g>
      <path d="M10 70 H86" stroke="rgba(255,255,255,.25)" />
    </svg>
  );
}

function Bank() {
  return (
    <svg viewBox="0 0 96 80" aria-hidden>
      <path d="M16 28 L48 10 L80 28 Z" fill="url(#mvl-metal)" stroke="#0e1014" strokeWidth="1" />
      <rect x="18" y="28" width="60" height="7" fill={V.steelHi} />
      <rect x="38" y="30" width="20" height="3" rx="1.5" fill="#0b0c0f" /><rect x="38" y="33" width="20" height="1" fill={V.gold1} opacity=".8" />
      {[24, 37, 52, 65].map((x) => <rect key={x} x={x} y="37" width="7" height="25" fill="url(#mvl-metal)" />)}
      <rect x="14" y="62" width="68" height="5" fill={V.steelHi} /><rect x="10" y="67" width="76" height="4" fill="#7d8591" />
    </svg>
  );
}

/** A stack of discs; `from` is the stack's first index in the page's twelve animated coins (the rest stay at rest). */
export function Coins({ n, from }: { n: number; from: number }) {
  if (n === 0) return null;
  return (
    <span aria-hidden className="mvl-coins">
      {Array.from({ length: n }, (_, k) => <span key={k} className="mvl-coin" data-drop={from + k < 12 || undefined} style={{ "--k": k, "--c": from + k } as React.CSSProperties} />)}
    </span>
  );
}

export function StationArt({ kind, lamps }: { kind: Kind; lamps?: Lamps }) {
  return kind === "vault" ? <VaultDoor lamps={lamps} /> : kind === "tray" ? <Tray /> : kind === "gate" ? <Gate /> : <Bank />;
}
