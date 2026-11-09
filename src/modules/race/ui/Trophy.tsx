// The Champions' Stage's decoration: the cup over first, a medal over second and third. Pictures only, no words (aria-hidden).
const METAL = {
  2: ["#eef1f5", "#b9c2ce", "#8792a2"],
  3: ["#f3c49b", "#c97b46", "#8c4f24"],
} as const;

export function Cup() {
  return (
    <span aria-hidden className="race-cup">
      <svg viewBox="0 0 64 72" className="race-cup-drop block w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="race-cup-gold" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#b08514" /><stop offset=".32" stopColor="#f6dd8a" /><stop offset=".5" stopColor="#fff3c4" /><stop offset=".72" stopColor="#e0b843" /><stop offset="1" stopColor="#8f6a0e" />
          </linearGradient>
          <linearGradient id="race-cup-shine" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id="race-cup-bowl"><path d="M14 6h36v14c0 14-8 22-18 22S14 34 14 20Z" /></clipPath>
        </defs>
        <g fill="none" stroke="url(#race-cup-gold)" strokeWidth="3.6" strokeLinecap="round">
          <path d="M15 11H9c-4 0-5.5 4-4.5 8 1.3 5.5 6 9 11.5 10.5" />
          <path d="M49 11h6c4 0 5.5 4 4.5 8-1.3 5.5-6 9-11.5 10.5" />
        </g>
        <path d="M14 6h36v14c0 14-8 22-18 22S14 34 14 20Z" fill="url(#race-cup-gold)" />
        <ellipse cx="32" cy="6" rx="18" ry="2.6" fill="#fff3c4" />
        <path d="m32 13 2.4 5 5.4.6-4 3.7 1.1 5.3L32 25l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6Z" fill="#b08514" opacity=".55" />
        <g clipPath="url(#race-cup-bowl)"><rect className="race-cup-shine" x="-6" y="0" width="14" height="44" fill="url(#race-cup-shine)" transform="skewX(-18)" /></g>
        <rect x="29" y="41" width="6" height="10" fill="url(#race-cup-gold)" />
        <path d="M22 51h20l4 9H18Z" fill="url(#race-cup-gold)" />
        <rect x="14" y="60" width="36" height="9" rx="2.5" fill="#3a2a10" />
        <rect x="14" y="60" width="36" height="2" rx="1" fill="#e0b843" opacity=".7" />
      </svg>
      <i className="race-spark" style={{ left: "-4%", top: "12%" }} /><i className="race-spark" style={{ right: "-6%", top: "4%" }} /><i className="race-spark" style={{ right: "6%", top: "48%" }} />
    </span>
  );
}

export function Medal({ place }: { place: 2 | 3 }) {
  const [a, b, c] = METAL[place];
  const id = `race-medal-${place}`;
  return (
    <span aria-hidden className="race-medal">
      <svg viewBox="0 0 40 52" className="block w-full h-auto">
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>
        </defs>
        <path d="M9 0h9l6 22h-9Z" fill="#8b47e0" /><path d="M31 0h-9l-6 22h9Z" fill="#e02b54" />
        <circle cx="20" cy="35" r="14" fill={`url(#${id})`} />
        <circle cx="20" cy="35" r="10" fill="none" stroke={c} strokeWidth="1.4" opacity=".7" />
        <path d="m20 29 1.8 3.7 4 .5-3 2.8.8 4L20 38l-3.6 2 .8-4-3-2.8 4-.5Z" fill={c} opacity=".75" />
        <path d="M10 30a11 11 0 0 1 8-8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".7" />
      </svg>
    </span>
  );
}
