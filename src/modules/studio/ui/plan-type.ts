// The plan page's shared type (2026-12-08), the same as Money's and Societies' of 2026-12-07 (money/ui/money/tones.ts): a section's heading
// with its count beside it, a small chip said in words, the side cards (plan-page.css), and a hairline strip of figures.
export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";
export const CHIP = "inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
export const SIDE = "pp-side";
export const SIDE_H = "pp-side-h";
/** A ringed card of the page's main column. */
export const CARD = "pp-card rounded-[18px] bg-surface p-4 min-w-0";
/** A strip of figures parted by hairlines (Money's head, Societies' At a glance). */
export const STRIP = "grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]";
/** A figure's number, display face. */
export const FIG = "font-display font-[800] leading-none tracking-[-0.035em] tabular-nums";
/** A gold chip, as Money writes "Delivered". */
export const GOLD = "bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink";
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
