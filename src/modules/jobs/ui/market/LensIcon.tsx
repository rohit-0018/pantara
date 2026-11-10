// The six readings' marks, redrawn from the prototype's set (legacy icons: spark, request, discount, eye, clock) on a 20px grid.
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export type LensName = "fits" | "open" | "recut" | "funded" | "quiet" | "soon";

const PATHS: Record<LensName, React.ReactNode> = {
  fits: <><path d="M10 2.6l1.7 4.9 4.9 1.7-4.9 1.7L10 15.8l-1.7-4.9-4.9-1.7 4.9-1.7z" {...S} /><path d="M15.6 14.4l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" fill="currentColor" stroke="none" /></>,
  open: <><path d="M10 3.4v7M10 3.4L7.2 6.2M10 3.4l2.8 2.8" {...S} /><path d="M4 11.4v2.2a3.4 3.4 0 003.4 3.4h5.2a3.4 3.4 0 003.4-3.4v-2.2" {...S} /></>,
  recut: <><path d="M10.4 2.8H16a1.2 1.2 0 011.2 1.2v5.6L9 17.8 2.2 11z" {...S} /><circle cx="13.4" cy="6.6" r="1.2" {...S} /><path d="M5.6 8.6l3.4 3.4M8.4 7.4l1.4 1.4" {...S} strokeWidth={1.4} /></>,
  funded: <><path d="M10 2.6l6 2.4v4.6c0 3.8-2.6 6.6-6 7.8-3.4-1.2-6-4-6-7.8V5z" {...S} /><path d="M7.2 10.2l2 2 3.8-4.2" {...S} /></>,
  quiet: <><path d="M2 10s3-5.4 8-5.4S18 10 18 10s-3 5.4-8 5.4S2 10 2 10z" {...S} /><circle cx="10" cy="10" r="2.4" {...S} /></>,
  soon: <><circle cx="10" cy="10" r="7" {...S} /><path d="M10 5.8V10l2.8 1.8" {...S} /></>,
};

export function LensIcon({ name, size = 20 }: { name: LensName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">{PATHS[name]}</svg>;
}
