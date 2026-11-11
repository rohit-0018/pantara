// The front door's canvas (legacy/src/components/Canvas.tsx): "Meet Pantara" set huge, the fields laid over it (twelve slots: the busiest fields take them) as coloured
// blocks, and the word changing colour where a block crosses it. The word is drawn once in ink and again over each white-ink block, clipped to
// it; everything is in percentages of the hero, so a block and its clip are the same four numbers at
// every width. The fields take the slots by how much open work they hold now, largest slot first: a reading of the market, not
// decoration. Still, unlike the prototype (no scroll drift): the blocks assemble once, in CSS (.cv-block), and the served page is final.
// Below 900px the same collage is hand-placed in portrait and scaled to the width (.cv-narrow); the words and doors follow in flow.
import Link from "next/link";
import { Fragment } from "react";
import { inkOn } from "./proto";

export type CanvasField = { id: string; name: string; n: number; open: boolean; hue: string; /** what is open in it, in one currency, to rank by */ value?: number };

const SLOT = [
  { x: 6.5, y: 11, w: 29, h: 21, dir: "x" }, { x: 75, y: 11, w: 25, h: 27, dir: "y" }, { x: 58, y: 35, w: 17, h: 13, dir: "y" },
  { x: 75, y: 55, w: 19, h: 12, dir: "x" }, { x: 38.5, y: 34, w: 15, h: 11, dir: "x" }, { x: 58, y: 49, w: 16, h: 11, dir: "y" },
  { x: 86, y: 69, w: 14, h: 10, dir: "y" }, { x: 66, y: 69, w: 12, h: 10, dir: "x" }, { x: 94.5, y: 40, w: 5.5, h: 13, dir: "y" },
  { x: 78.5, y: 69, w: 6.5, h: 10, dir: "x" }, { x: 0, y: 4, w: 4.5, h: 9, dir: "y" }, { x: 1.5, y: 37, w: 4, h: 15, dir: "x" },
].sort((a, z) => z.w * z.h - a.w * a.h); // the largest slot goes to the field with the most open work

// the portrait slots, in the same rank order (x, w in % of width; y, h in cqw of a 122cqw-tall hero)
const PH = 122;
const P = (x: number, y: number, w: number, h: number, dir: "x" | "y") => ({ x, y: (y / PH) * 100, w, h: (h / PH) * 100, dir });
const PORTRAIT = [
  P(38, 49, 56, 30, "y"), P(6.5, 8, 50, 22, "x"), P(6.5, 83, 46, 20, "x"), P(14, 62, 22, 17, "y"), P(56, 83, 30, 20, "y"), P(52, 36, 34, 10, "x"),
  P(14, 106, 24, 14, "y"), P(41, 106, 28, 14, "x"), P(89, 86, 11, 14, "y"), P(72, 106, 14, 14, "x"), P(0, 44, 12, 16, "x"), P(0, 0, 10, 8, "y"),
];

// where the word sits, in the same percentages: a block mostly under it is the word's, and carries no label
const WORD = { x: 6.5, y: 18, w: 53.5, h: 28 };
const WORD_P = { x: 6.5, y: (10 / PH) * 100, w: 85, h: (31 / PH) * 100 };
const underWord = (s: { x: number; y: number; w: number; h: number }, word = WORD) => {
  const ox = Math.max(0, Math.min(s.x + s.w, word.x + word.w) - Math.max(s.x, word.x));
  const oy = Math.max(0, Math.min(s.y + s.h, word.y + word.h) - Math.max(s.y, word.y));
  return (ox * oy) / (s.w * s.h) > 0.25;
};

const box = (s: (typeof SLOT)[number], i: number, sc?: boolean) => ({ position: "absolute", left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%`, borderRadius: sc ? `${(i % 4 === 0 ? 14 : 8) / 14}cqw` : i % 4 === 0 ? 14 : 8, overflow: "hidden", display: "block",
  "--delay": `${40 + i * 24}ms`, "--o": s.dir === "x" ? "left center" : "center top", "--sx": s.dir === "x" ? "0" : "1", "--sy": s.dir === "x" ? "1" : "0" }) as React.CSSProperties;

function Head({ ink, sc }: { ink: string; sc?: boolean }) {
  return (
    <span style={{ position: "absolute", left: "6.5%", top: sc ? `${(10 / PH) * 100}%` : "13%", right: 0, display: "block" }}>
      <span className="display" style={{ display: "block", fontSize: sc ? "9cqw" : "clamp(24px, 3.6vw, 52px)", color: ink, letterSpacing: "-0.02em", lineHeight: 1, marginBottom: "0.06em", wordSpacing: 0 }}>Meet</span>
      <span className="display" style={{ display: "block", fontSize: sc ? "25cqw" : "clamp(68px, 15.2vw, 232px)", color: ink, letterSpacing: "-0.055em", lineHeight: 0.86, whiteSpace: "nowrap", wordSpacing: 0 }}>Pantara</span>
    </span>
  );
}

const said = (f: CanvasField) => (!f.open ? `${f.name}: not open for posting yet` : f.n === 0 ? `${f.name}: nothing open yet` : `${f.name}: ${f.n} job${f.n === 1 ? "" : "s"} open`);

/** `lede` is the page's one h1; `doors` the two buttons; `figures` the record along the foot, only those that are not empty. */
export function Canvas({ fields, lede, doors, figures }: { fields: CanvasField[]; lede: string; doors: React.ReactNode; figures: { value: React.ReactNode; label: string }[] }) {
  // by open value, as the prototype ranks them; the count breaks a tie (Differences 7)
  const ranked = [...fields].sort((a, z) => Number(z.open) - Number(a.open) || (z.value ?? 0) - (a.value ?? 0) || z.n - a.n).slice(0, SLOT.length);
  const busiest = Math.max(0, ...ranked.map((f) => f.n));
  const blocks = (sc?: boolean) => (
    <>
      {ranked.map((f, i) => {
      const s = (sc ? PORTRAIT : SLOT)[i]!; const ink = inkOn(f.hue); const wide = s.w >= (sc ? 22 : 9); const white = ink !== "var(--color-on-brand)";
      const style = { ...box(s, i, sc), background: f.hue } as React.CSSProperties;
      const label = !underWord(s, sc ? WORD_P : WORD) && <span aria-hidden className="absolute font-bold leading-[1.2]" style={{ left: sc ? 8 : wide ? 13 : 6, right: sc ? 8 : wide ? 13 : 6, bottom: sc ? 7 : wide ? 11 : 7, color: ink, textAlign: wide ? "left" : "center", fontSize: sc ? (wide ? 11 : 10) : wide ? 13 : 10, letterSpacing: wide ? "-0.01em" : "0.06em" }}>{wide ? f.name : f.id}</span>;
      const clip = white && (
        <span aria-hidden className="cv-block cv-clip pointer-events-none !z-[4]" style={box(s, i, sc)}>
          <span style={{ position: "absolute", left: `${(-s.x / s.w) * 100}%`, top: `${(-s.y / s.h) * 100}%`, width: `${(100 / s.w) * 100}%`, height: `${(100 / s.h) * 100}%`, background: f.hue }}><Head ink={ink} sc={sc} /></span>
          {label}
        </span>
      );
      return (
        <Fragment key={f.id}>
          {f.open ? <Link href={`/market?field=${f.id}`} aria-label={said(f)} title={said(f)} className="cv-block" style={style}>{!white && label}</Link>
            : <span role="img" aria-label={said(f)} title={said(f)} className="cv-block" style={style}>{!white && label}</span>}
          {clip}
        </Fragment>
      );
    })}
    </>
  );
  const foot = figures.length > 0 && (
    <span className="flex gap-x-[clamp(15px,3vw,46px)] gap-y-3 flex-wrap">
      {figures.map((f, i) => (
        <span key={f.label} className="arrive grid gap-px" style={{ "--delay": `${410 + i * 34}ms` } as React.CSSProperties}>
          <span className="font-mono text-[20px] font-[800] leading-tight">{f.value}</span>
          <span className="text-[11.5px] font-semibold tracking-[0.1em] uppercase text-ink-3">{f.label}</span>
        </span>
      ))}
    </span>
  );
  return (
    <section className="canvas relative overflow-hidden" aria-label="Meet Pantara">
      {/* narrow: the word, then the fields as a strip of colour, then the words and the doors */}
      <div className="cv-narrow hidden pt-6 pb-8">
        <div className="grid gap-5">
          <div className="relative" style={{ aspectRatio: `100 / ${PH}`, containerType: "inline-size" }} role="group" aria-label="Open work, by colour">
            {blocks(true)}
            <div aria-hidden className="absolute inset-0 pointer-events-none z-[3]"><Head ink="var(--color-ink)" sc /></div>
          </div>
          <h1 className="font-sans text-[clamp(17px,4.6vw,22px)] leading-[1.35]" style={{ fontWeight: 400, letterSpacing: 0 }}>{lede}</h1>
          <div className="grid gap-2.5 [&>*]:justify-center">{doors}</div>
          {foot}
        </div>
      </div>

      {/* wide: the composition, tall enough for the doors; the figures in flow below it (Differences 10) */}
      <div className="cv-wide relative mx-auto max-w-[1400px]" style={{ minHeight: "max(min(86vh, 900px), 500px)" }}>
        {/* colour, then the ink word, then each white-ink block's clip: no doubled edge (Differences 7) */}
        {blocks()}
        <div aria-hidden className="absolute inset-0 pointer-events-none z-[3]"><Head ink="var(--color-ink)" /></div>
        <div className="absolute grid gap-5 z-[4]" style={{ left: "6.5%", top: "60%", width: "min(46%, 560px)" }}>
          <h1 className="arrive font-sans text-[clamp(16px,1.75vw,24px)] leading-[1.4]" style={{ fontWeight: 400, letterSpacing: 0 }}>{lede}</h1>
          <div className="arrive flex gap-2.5 flex-wrap" style={{ "--delay": "80ms" } as React.CSSProperties}>{doors}</div>
        </div>
      </div>
      {foot && <div className="cv-wide mx-auto max-w-[1400px] px-[6.5%] pb-[18px]">{foot}</div>}
    </section>
  );
}
