import { MEMBER_BY_HANDLE } from "@/lib/seed";

/* The identity square. Wire objective 16: a member's hue and face appear wherever
   their name is mentioned. The picker discards its result at the call site — the
   hue and face live on the member row, not in the component.

   Hue is the one generative colour in the product. It is heavily desaturated so a
   page of sixty members reads as a set of tinted stamps rather than a rainbow, and
   so it never competes with the seal or the house voice. */

const FACES: ((s: number) => React.ReactNode)[] = [
  (s) => <path d={`M${s/2} ${s*.2}L${s*.8} ${s/2}L${s/2} ${s*.8}L${s*.2} ${s/2}Z`} />,
  (s) => <><rect x={s*.2} y={s*.3} width={s*.6} height={s*.12} /><rect x={s*.2} y={s*.58} width={s*.6} height={s*.12} /></>,
  (s) => <circle cx={s/2} cy={s/2} r={s*.27} />,
  (s) => <path d={`M${s/2} ${s*.22}L${s*.81} ${s*.75}L${s*.19} ${s*.75}Z`} />,
  (s) => <><rect x={s*.44} y={s*.18} width={s*.12} height={s*.64} /><rect x={s*.18} y={s*.44} width={s*.64} height={s*.12} /></>,
  (s) => <><circle cx={s/2} cy={s*.26} r={s*.1} /><circle cx={s/2} cy={s/2} r={s*.1} /><circle cx={s/2} cy={s*.74} r={s*.1} /></>,
  (s) => <path d={`M${s*.2} ${s*.2}H${s/2}V${s*.8}H${s*.2}Z`} />,
  (s) => <><circle cx={s/2} cy={s/2} r={s*.27} fill="none" strokeWidth={s*.13} stroke="currentColor" /></>,
  (s) => <path d={`M${s*.3} ${s*.22}L${s*.66} ${s/2}L${s*.3} ${s*.78}`} fill="none" strokeWidth={s*.13} stroke="currentColor" />,
  (s) => <><rect x={s*.2} y={s*.2} width={s*.28} height={s*.28} /><rect x={s*.52} y={s*.52} width={s*.28} height={s*.28} /></>,
  (s) => <><rect x={s*.3} y={s*.2} width={s*.12} height={s*.6} /><circle cx={s*.64} cy={s*.66} r={s*.12} /></>,
  (s) => <><path d={`M${s*.24} ${s*.24}L${s*.76} ${s*.76}`} strokeWidth={s*.13} stroke="currentColor" /><path d={`M${s*.76} ${s*.24}L${s*.24} ${s*.76}`} strokeWidth={s*.13} stroke="currentColor" /></>,
];

export function IdentitySquare({
  handle, size = 18, title,
}: { handle: string; size?: number; title?: boolean }) {
  const m = MEMBER_BY_HANDLE[handle];
  const hue = m?.hue ?? 0;
  const face = m?.face ?? 0;
  const ground = `hsl(${hue} 62% 88%)`;
  const ink = `hsl(${hue} 58% 34%)`;
  return (
    <svg
      width={size} height={size} viewBox={`0 0 ${size} ${size}`}
      style={{ display: "block", flex: "0 0 auto", color: ink }}
      aria-hidden={!title}
      role={title ? "img" : undefined}
    >
      {title && <title>{m?.name ?? handle}</title>}
      <rect width={size} height={size} /* §SYSTEM-9 · the radius grammar: a mark 24px and over is a control
         surface and takes --r-xs. Below that it is a sub-token detail and
         scales, because 10px on a 16px square is a circle. */
        rx={size >= 24 ? 10 : Math.max(3, size * 0.24)} fill={ground} />
      <g fill={ink}>{FACES[face % 12](size)}</g>
      {m?.removed && (
        <path d={`M0 ${size}L${size} 0`} stroke="var(--color-ink-3)" strokeWidth={1.5} />
      )}
    </svg>
  );
}
