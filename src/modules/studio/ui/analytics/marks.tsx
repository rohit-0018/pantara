// The marks the analytics cards, their sheet and the head share, server-safe: the Sample and Coming soon tags, a card's icon tile and
// the two pill styles (the quiet one that lights in the brand's tint on hover, and the line).
import { Icon, type IconName } from "@/ui/icons";

export const Tag = ({ children, title }: { children: React.ReactNode; title: string }) => (
  <span title={title} className="shrink-0 inline-flex items-center h-5 rounded-full border border-dashed border-ink-3 px-2 text-[10.5px] font-semibold tracking-[0.02em] text-ink-2">{children}</span>
);
export const SampleTag = () => <Tag title="Sample data: nothing is stored behind this card yet">Sample</Tag>;

/** A card's mark: its icon in the colour the data gives it, on a tint of that colour (a light tint of it at night, through .hue-ink). */
export function IconTile({ icon, accent, size = 32 }: { icon: IconName; accent: string; size?: number }) {
  return (
    <span aria-hidden className="hue-ink shrink-0 grid place-items-center rounded-[10px]" style={{ width: size, height: size, background: `color-mix(in srgb, ${accent} 16%, var(--color-surface))`, "--hue-ink": accent } as React.CSSProperties}>
      <Icon name={icon} size={Math.round(size * 0.5)} />
    </span>
  );
}

const PILL = "relative z-10 inline-flex items-center gap-1.5 h-9 rounded-full px-4 text-[12.5px] font-semibold transition-colors duration-200 [transition-timing-function:cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
/** quiet: the house's quiet button (ui/prim BTN.quiet), the sunk ground lighting in the brand's tint on hover; at rest it is not orange, or
 *  a grid of cards reads as a wall of persimmon (2026-11-23 review) */
export const QUIET = `${PILL} bg-sunk text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_20%,transparent)]`;
export const LINE = `${PILL} border border-line text-ink-2 hover:text-ink hover:border-ink-3`;

/** at least 272px a card and never more than four to a row */
export const GRID = "grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,max(272px,calc((100%_-_48px)/4))),1fr))]";
