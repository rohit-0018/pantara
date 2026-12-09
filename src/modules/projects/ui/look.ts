// The Projects list's and Edit details' shared type (2026-12-08), the same as Money's and Societies' of 2026-12-07: a section's heading with
// its count beside it, a chip said in words, the quiet side card (list.css), a ringed tile that lights when picked, and the segmented
// control's buttons.
export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";
export const CHIP = "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap";
export const SIDE = "prj-side-card";
export const SIDE_H = "prj-side-h";
/** A choice drawn as DoorPick's tile: ringed, the brand's tint and ring once checked. */
export const TILE = "flex items-center gap-2.5 min-w-0 rounded-[14px] bg-surface px-3 py-2.5 text-[13.5px] font-semibold text-ink-2 cursor-pointer transition-[background-color,color,box-shadow] duration-200 shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-sunk has-[:checked]:text-ink has-[:checked]:bg-[color:var(--tint-brand)] has-[:checked]:shadow-[inset_0_0_0_1.5px_var(--color-brand)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink motion-reduce:transition-none";
/** The same choice as a round chip, for short words in a row. */
export const PICK = "flex items-center h-8 px-3.5 rounded-full bg-surface text-[13px] font-semibold text-ink-2 cursor-pointer transition-[background-color,color,box-shadow] duration-200 shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-sunk has-[:checked]:text-ink has-[:checked]:bg-[color:var(--tint-brand)] has-[:checked]:shadow-[inset_0_0_0_1.5px_var(--color-brand)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink motion-reduce:transition-none";
/** A soft square holding an icon. */
export const SQUARE = "grid place-items-center size-8 shrink-0 rounded-[10px] bg-sunk text-ink";
/** A tick box drawn beside a hidden checkbox (the input is its `peer`): ringed, the brand's fill and a check once ticked. */
export const BOX = "grid place-items-center size-5 shrink-0 rounded-[6px] bg-surface text-transparent shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors duration-200 peer-checked:bg-brand peer-checked:text-[#1b1420] peer-checked:shadow-none motion-reduce:transition-none";
