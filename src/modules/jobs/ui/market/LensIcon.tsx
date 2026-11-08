// The six readings' marks on a 20px grid, two-toned: a soft fill of the reading's colour under a clean stroke, and a glint of light that
// sweeps across each one every few seconds (clipped to its own shape). Each also moves in its own way (globals.css · .lens-ico): the
// sparks twinkle in turn, the arrow lifts out of its tray, the flame flickers and throws embers, the tag's cut line runs, the eye looks
// about and blinks, the clock's hand goes round under a pulse. More so while the row is hovered; all of it still under reduced motion.
// Each reading is drawn once on the page, so its name makes its clip and gradient ids unique.
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export type LensName = "fits" | "open" | "hot" | "recut" | "quiet" | "soon";

/** Each mark: its silhouette (the soft fill, and what the glint is clipped to) and its strokes. */
const MARKS: Record<LensName, { sil: React.ReactNode; draw: React.ReactNode }> = {
  fits: {
    sil: <path d="M8.6 2.4l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4L7 10 2.6 8.4 7 6.8z" />,
    draw: <>
      <path className="li-a" d="M8.6 2.4l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4L7 10 2.6 8.4 7 6.8z" {...S} />
      <path className="li-b" d="M15.2 11.6l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z" fill="currentColor" stroke="none" />
      <circle className="li-c" cx="15.6" cy="4.4" r="1" fill="currentColor" />
    </>,
  },
  open: {
    sil: <path d="M3.8 11.2v2.6a3.4 3.4 0 003.4 3.4h5.6a3.4 3.4 0 003.4-3.4v-2.6z" />,
    draw: <>
      <path d="M3.8 11.2v2.6a3.4 3.4 0 003.4 3.4h5.6a3.4 3.4 0 003.4-3.4v-2.6" {...S} />
      <g className="li-a"><path d="M10 12.2V3.2M10 3.2L7 6.2M10 3.2l3 3" {...S} /></g>
      <path className="li-b" d="M7.4 14.2h5.2" {...S} strokeWidth={1.3} opacity={0.55} />
    </>,
  },
  hot: {
    sil: <path d="M10 18c-3.3 0-5.7-2.3-5.7-5.4 0-2.7 1.8-4.2 2.9-5.9.6 1.3 1.5 2 2.3 2.2-.2-2.7 1-5.2 3.2-6.7.2 2.5 1.5 4 2.5 5.4.8 1.3 1.5 2.5 1.5 4.3 0 3.3-2.7 6.1-6.7 6.1z" />,
    draw: <>
      <path className="li-a" d="M10 18c-3.3 0-5.7-2.3-5.7-5.4 0-2.7 1.8-4.2 2.9-5.9.6 1.3 1.5 2 2.3 2.2-.2-2.7 1-5.2 3.2-6.7.2 2.5 1.5 4 2.5 5.4.8 1.3 1.5 2.5 1.5 4.3 0 3.3-2.7 6.1-6.7 6.1z" {...S} />
      <path className="li-b" d="M10 18c-1.5 0-2.6-1.1-2.6-2.5 0-1.5 1.3-2.4 2-3.7 1 1.1 3.1 2 3.1 3.9 0 1.3-1.1 2.3-2.5 2.3z" fill="currentColor" stroke="none" />
      <circle className="li-c" cx="15.4" cy="4.6" r=".9" fill="currentColor" />
      <circle className="li-d" cx="5" cy="5.4" r=".7" fill="currentColor" />
    </>,
  },
  recut: {
    sil: <path d="M10.4 2.8H16a1.2 1.2 0 011.2 1.2v5.6L9 17.8 2.2 11z" />,
    draw: <g className="li-a">
      <path d="M10.4 2.8H16a1.2 1.2 0 011.2 1.2v5.6L9 17.8 2.2 11z" {...S} />
      <circle cx="13.6" cy="6.4" r="1.3" {...S} />
      <path className="li-b" d="M5.4 8.4l6.2 6.2" {...S} strokeWidth={1.4} strokeDasharray="1.6 1.8" />
    </g>,
  },
  quiet: {
    sil: <path d="M1.8 10s3.1-5.6 8.2-5.6S18.2 10 18.2 10s-3.1 5.6-8.2 5.6S1.8 10 1.8 10z" />,
    draw: <g className="li-a">
      <path d="M1.8 10s3.1-5.6 8.2-5.6S18.2 10 18.2 10s-3.1 5.6-8.2 5.6S1.8 10 1.8 10z" {...S} />
      <g className="li-b"><circle cx="10" cy="10" r="2.6" {...S} /><circle cx="10.9" cy="9.1" r=".8" fill="currentColor" /></g>
    </g>,
  },
  soon: {
    sil: <circle cx="10" cy="10.6" r="7" />,
    draw: <>
      <circle className="li-c" cx="10" cy="10.6" r="7" {...S} />
      <path d="M7.6 2.2h4.8" {...S} />
      <path className="li-a" d="M10 6.4v4.2l2.8 1.8" {...S} />
    </>,
  },
};

export function LensIcon({ name, size = 20 }: { name: LensName; size?: number }) {
  const m = MARKS[name]; const clip = `li-clip-${name}`, glint = `li-glint-${name}`;
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="lens-ico shrink-0 overflow-visible" data-lens={name}>
      <defs>
        <clipPath id={clip}>{m.sil}</clipPath>
        <linearGradient id={glint} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="li-tint" fill="currentColor">{m.sil}</g>
      {m.draw}
      <g clipPath={`url(#${clip})`}><g transform="rotate(22 10 10)"><rect className="li-glint" x="-9" y="-6" width="5" height="32" fill={`url(#${glint})`} /></g></g>
    </svg>
  );
}
