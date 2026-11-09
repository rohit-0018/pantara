// A loading state rather than an empty one while the page waits (SPEC §Every screen · 4). Only on routes that never 404. Drawn in the
// page's own shape (the band, the grouped index, the Overview tiles), so nothing jumps when it lands.
import { Block } from "@/ui/Skeleton";

export default function Loading() {
  return (
    <div className="grid gap-6 pt-2" role="status" aria-busy="true" aria-live="polite">
      <div className="rounded-[40px] bg-brand-deep px-6 py-7 md:px-10 md:py-8 grid gap-6 xl:grid-cols-2 items-center">
        <div className="flex gap-6 items-center"><div className="size-[64px] md:size-[88px] rounded-[26px] bg-brand-deep2 sk sk-dark" /><div className="grid gap-3"><div className="h-9 w-56 rounded-full bg-brand-deep2 sk sk-dark" /><div className="h-4 w-40 rounded-full bg-brand-deep2 sk sk-dark" /></div></div>
        <div className="h-[150px] rounded-[28px] bg-brand-deep2 sk sk-dark" />
      </div>
      <div className="grid gap-5 lg:gap-8 lg:grid-cols-[256px_minmax(0,1fr)] items-start">
        <div className="hidden lg:grid gap-2">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Block key={i} className="h-11 !rounded-[14px]" />)}</div>
        <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">{[0, 1, 2, 3, 4, 5].map((i) => <Block key={i} className="h-[188px] !rounded-[24px]" />)}</div>
      </div>
      <span className="sr-only">Loading Settings</span>
    </div>
  );
}
