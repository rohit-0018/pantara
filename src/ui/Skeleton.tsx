// The loading state of a page, shaped like the page it stands in for and naming it, so Market and My Work no longer wait behind
// the same three grey blocks and the real layout lands where the blocks were (26 V-7; SPEC §Every screen · 4).
import { clsx } from "clsx";
import "./skeleton.css";

export type SkeletonShape = "board" | "list" | "form" | "split" | "home";

export const Block = ({ className }: { className?: string }) => <div aria-hidden className={clsx("sk rounded-[20px] bg-sunk", className)} />;

const Card = ({ className }: { className?: string }) => (
  <div aria-hidden className={clsx("rounded-[20px] bg-surface p-5 grid gap-3 content-start", className)}>
    <Block className="size-9 !rounded-full" /><Block className="h-4 w-2/3 !rounded-full" /><Block className="h-3 w-full !rounded-full" /><Block className="h-3 w-1/2 !rounded-full" />
  </div>
);

const Row = () => (
  <div aria-hidden className="rounded-[20px] bg-surface h-[64px] px-4 flex items-center gap-3">
    <Block className="size-8 shrink-0 !rounded-full" /><div className="grid gap-2 flex-1"><Block className="h-3.5 w-1/3 !rounded-full" /><Block className="h-3 w-3/4 !rounded-full" /></div>
  </div>
);

export function PageSkeleton({ shape, title }: { shape: SkeletonShape; /** what is loading, said in words: "My Work", "the Market" */ title: string }) {
  return (
    <div className="sk-in grid gap-6 pt-2" role="status" aria-busy="true" aria-live="polite">
      {shape === "home" ? (
        // Home: the account strip's dark room with its five figures, then the rows of what needs you
        <div className="sk-hero rounded-[40px] bg-brand-deep px-6 py-7 md:px-10 md:py-8 grid gap-6">
          <div className="grid gap-2"><span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-oink-2">Loading</span><span className="font-display font-[800] text-[26px] md:text-[32px] tracking-[-0.03em] text-oink-2">{title}</span></div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">{[0, 1, 2, 3, 4].map((i) => <div key={i} aria-hidden className="sk sk-dark rounded-[16px] border border-oline h-[88px]" />)}</div>
        </div>
      ) : (
        <div className="sk-hero room-grain rounded-[40px] bg-sunk px-6 py-7 md:px-10 md:py-9 grid gap-3 content-start" style={{ minHeight: shape === "board" ? 260 : 150 }}>
          <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Loading</span>
          <span className="font-display font-[800] text-[26px] md:text-[32px] tracking-[-0.03em] text-ink-3">{title}</span>
        </div>
      )}
      {shape === "board" && (
        <>
          <div className="flex gap-2 flex-wrap">{[96, 120, 88, 104].map((w) => <Block key={w} className="h-8 !rounded-full" />)}</div>
          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Card key={i} className="h-[190px]" />)}</div>
        </>
      )}
      {(shape === "list" || shape === "home") && <div className="grid gap-2">{[0, 1, 2, 3, 4, 5, 6].map((i) => <Row key={i} />)}</div>}
      {shape === "form" && <div className="grid gap-4 max-w-[760px]">{[0, 1, 2, 3].map((i) => <div key={i} className="grid gap-2"><Block className="h-3 w-32 !rounded-full" /><Block className="h-11 !rounded-[12px]" /></div>)}<Block className="h-11 w-40 !rounded-full" /></div>}
      {shape === "split" && <div className="grid gap-4 lg:grid-cols-[1fr_340px]"><div className="grid gap-3">{[0, 1, 2].map((i) => <Card key={i} className="h-[150px]" />)}</div><div className="grid gap-3 content-start">{[0, 1].map((i) => <Card key={i} className="h-[120px]" />)}</div></div>}
      <span className="sr-only">Loading {title}</span>
    </div>
  );
}
