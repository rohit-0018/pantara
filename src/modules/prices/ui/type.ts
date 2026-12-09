// The Prices page's shared type (2026-12-08), the same classes the Money overview and Societies draw with (money/ui/money/tones.ts,
// societies/ui/type.ts): a section's heading with its count beside it, a chip said in words, a read-only list in a ringed card, a card
// of the grid, and the quiet side card (prices.css).
export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";
export const CHIP = "inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
export const ROWS = "rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] overflow-hidden grid";
export const ROW_LI = "min-w-0 border-b border-line last:border-0";
export const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 md:px-5 py-3.5 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none";
export const CARD = "pr-card grid gap-3 rounded-[18px] bg-surface p-4 min-w-0";
export const SIDE = "pr-side-card";
export const SIDE_H = "pr-side-h";
/** A segment of a segmented control, as the Societies toolbar draws one. */
export const SEG = "shrink-0 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-[color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink motion-reduce:transition-none";
export const SEG_ON = "relative isolate text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]";
export const SEG_OFF = "text-ink-2 hover:text-ink";
/** A toolbar pill that opens a fold, as the Societies search box sits. */
export const PILL = "cursor-pointer list-none inline-flex items-center gap-2 h-10 px-4 rounded-full bg-surface text-[13px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_30%,transparent)] motion-reduce:transition-none [&::-webkit-details-marker]:hidden";
