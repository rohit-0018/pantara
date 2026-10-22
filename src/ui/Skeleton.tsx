// The loading state of a page, shaped like the page it stands in for and naming it, so Market and My Work no longer wait behind
// the same three grey blocks and the real layout lands where the blocks were (26 V-7; SPEC §Every screen · 4).
import { clsx } from "clsx";

export type SkeletonShape = "board" | "list" | "form" | "split";

export const Block = ({ className }: { className?: string }) => <div aria-hidden className={clsx("rounded-[20px] bg-sunk animate-pulse motion-reduce:animate-none", className)} />;

export function PageSkeleton({ shape, title }: { shape: SkeletonShape; /** what is loading, said in words: "My Work", "the Market" */ title: string }) {
  return (
    <div className="grid gap-6 pt-2" role="status" aria-busy="true" aria-live="polite">
      <div className="rounded-[40px] bg-sunk px-6 py-7 md:px-10 md:py-9 grid gap-3 content-start" style={{ minHeight: shape === "board" ? 260 : 150 }}>
        <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Loading</span>
        <span className="font-display font-[800] text-[26px] md:text-[32px] tracking-[-0.03em] text-ink-3">{title}</span>
      </div>
      {shape === "board" && (
        <>
          <div className="flex gap-2 flex-wrap">{[96, 120, 88, 104].map((w) => <Block key={w} className="h-8 !rounded-full" />)}</div>
          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Block key={i} className="h-[190px]" />)}</div>
        </>
      )}
      {shape === "list" && <div className="grid gap-2">{[0, 1, 2, 3, 4, 5, 6].map((i) => <Block key={i} className="h-[64px]" />)}</div>}
      {shape === "form" && <div className="grid gap-4 max-w-[760px]">{[0, 1, 2, 3].map((i) => <div key={i} className="grid gap-2"><Block className="h-3 w-32 !rounded-full" /><Block className="h-11 !rounded-[12px]" /></div>)}<Block className="h-11 w-40 !rounded-full" /></div>}
      {shape === "split" && <div className="grid gap-4 lg:grid-cols-[1fr_340px]"><div className="grid gap-3">{[0, 1, 2].map((i) => <Block key={i} className="h-[150px]" />)}</div><div className="grid gap-3 content-start">{[0, 1].map((i) => <Block key={i} className="h-[120px]" />)}</div></div>}
      <span className="sr-only">Loading {title}</span>
    </div>
  );
}
