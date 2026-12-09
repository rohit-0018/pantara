// The Societies pages' shared type (2026-12-07): a section's heading with its count beside it, a chip said in words, and the quiet
// side card's two classes (societies.css).
export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";
export const CHIP = "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap";
export const SIDE = "soc-side-card";
export const SIDE_H = "soc-side-h";
/** A company's or a society's letters, for a square that stands in for a picture. */
export const initials = (name: string) => name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)![0]!.toUpperCase()).join("") || "?";
