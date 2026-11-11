// The prototype's identity square (legacy/src/components/IdentitySquare.tsx): a company's own tinted stamp, one of twelve faces on one
// desaturated hue. The prototype kept hue and face on its fixture member rows; here both come from the handle, so a company always gets
// the same square and no column is needed. Decoration only: the name is always said beside it.
const FACES: ((s: number) => React.ReactNode)[] = [
  (s) => <path d={`M${s / 2} ${s * .2}L${s * .8} ${s / 2}L${s / 2} ${s * .8}L${s * .2} ${s / 2}Z`} />,
  (s) => <><rect x={s * .2} y={s * .3} width={s * .6} height={s * .12} /><rect x={s * .2} y={s * .58} width={s * .6} height={s * .12} /></>,
  (s) => <circle cx={s / 2} cy={s / 2} r={s * .27} />,
  (s) => <path d={`M${s / 2} ${s * .22}L${s * .81} ${s * .75}L${s * .19} ${s * .75}Z`} />,
  (s) => <><rect x={s * .44} y={s * .18} width={s * .12} height={s * .64} /><rect x={s * .18} y={s * .44} width={s * .64} height={s * .12} /></>,
  (s) => <><circle cx={s / 2} cy={s * .26} r={s * .1} /><circle cx={s / 2} cy={s / 2} r={s * .1} /><circle cx={s / 2} cy={s * .74} r={s * .1} /></>,
  (s) => <path d={`M${s * .2} ${s * .2}H${s / 2}V${s * .8}H${s * .2}Z`} />,
  (s) => <circle cx={s / 2} cy={s / 2} r={s * .27} fill="none" strokeWidth={s * .13} stroke="currentColor" />,
  (s) => <path d={`M${s * .3} ${s * .22}L${s * .66} ${s / 2}L${s * .3} ${s * .78}`} fill="none" strokeWidth={s * .13} stroke="currentColor" />,
  (s) => <><rect x={s * .2} y={s * .2} width={s * .28} height={s * .28} /><rect x={s * .52} y={s * .52} width={s * .28} height={s * .28} /></>,
  (s) => <><rect x={s * .3} y={s * .2} width={s * .12} height={s * .6} /><circle cx={s * .64} cy={s * .66} r={s * .12} /></>,
  (s) => <><path d={`M${s * .24} ${s * .24}L${s * .76} ${s * .76}`} strokeWidth={s * .13} stroke="currentColor" /><path d={`M${s * .76} ${s * .24}L${s * .24} ${s * .76}`} strokeWidth={s * .13} stroke="currentColor" /></>,
];

/** FNV-1a over the handle: the same handle, the same hue and face, on the server and in the browser. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export function identityOf(handle: string): { hue: number; face: number } {
  const h = hash(handle);
  return { hue: h % 360, face: (h >>> 9) % FACES.length };
}

export function IdentitySquare({ handle, size = 18 }: { handle: string; size?: number }) {
  const { hue, face } = identityOf(handle);
  const ink = `light-dark(hsl(${hue} 58% 34%), hsl(${hue} 70% 78%))`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block", flex: "0 0 auto", color: ink }} aria-hidden>
      {/* a mark 24px and over takes the control radius; below it the radius scales, or a 16px square reads as a circle */}
      <rect width={size} height={size} rx={size >= 24 ? 10 : Math.max(3, size * 0.24)} style={{ fill: `light-dark(hsl(${hue} 62% 88%), hsl(${hue} 40% 22%))` }} />
      <g style={{ fill: ink }}>{FACES[face]!(size)}</g>
    </svg>
  );
}
