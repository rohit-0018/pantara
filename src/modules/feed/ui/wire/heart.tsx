// The like's heart and its face (the icon with its count), shared by the post (drawn on the server) and the like's press (./Like, in the
// browser). A new `k` remounts the icon and the count, so the press's pop and roll play from their start (wire-depth.css, data-like).
const SVG = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function Heart({ on }: { on?: boolean }) {
  return <svg {...SVG} fill={on ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z" /></svg>;
}

export const likeFace = (n: number, on: boolean, k = 0) => <><span key={`i${k}`} className="wa-i"><Heart on={on} /></span>{n > 0 && <span key={`n${k}`} className="wa-n">{n}</span>}</>;
