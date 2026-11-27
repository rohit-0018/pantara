// A loading state for the list alone (SPEC §Every screen · 4): the list sits in its own route group so this never wraps a detail page that can 404 (design/16-audit-3 row 6).
// Shaped like the two panes it stands in for (the list's head, the search pill, squared faces with two lines; the open thread beside it), so the page lands where the blocks were.
import { Block } from "@/ui/Skeleton";

export default function Loading() {
  return (
    <div className="sk-in mt-2 grid min-w-0 rounded-[22px] bg-surface border border-line lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)] lg:h-[calc(100dvh-88px)] lg:min-h-[560px] lg:-mb-[72px] overflow-hidden" role="status" aria-busy="true" aria-live="polite">
      <div className="grid content-start gap-3 p-4 lg:border-r lg:border-line">
        <div className="flex items-center justify-between"><Block className="h-6 w-24 !rounded-full" /><div className="flex gap-2"><Block className="h-9 w-16 !rounded-full" /><Block className="size-9 !rounded-full" /><Block className="size-9 !rounded-full" /></div></div>
        <Block className="h-11 !rounded-full" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} aria-hidden className="flex items-center gap-3 px-1 py-2"><Block className="size-[52px] shrink-0 !rounded-[14px]" /><div className="grid gap-2 flex-1"><Block className="h-3.5 w-1/2 !rounded-full" /><Block className="h-3 w-4/5 !rounded-full" /></div></div>
        ))}
      </div>
      <div className="hidden lg:grid grid-rows-[auto_1fr_auto]">
        <div className="flex items-center gap-3 px-5 py-3 border-b border-line-2"><Block className="size-10 !rounded-[11px]" /><div className="grid gap-2"><Block className="h-3.5 w-40 !rounded-full" /><Block className="h-3 w-28 !rounded-full" /></div></div>
        <div className="grid content-end gap-2 p-5"><Block className="h-10 w-1/2 !rounded-[24px]" /><Block className="h-10 w-2/5 justify-self-end !rounded-[24px]" /><Block className="h-10 w-1/3 !rounded-[24px]" /></div>
        <div className="px-4 py-3 border-t border-line-2"><Block className="h-12 !rounded-[24px]" /></div>
      </div>
      <span className="sr-only">Loading your inbox</span>
    </div>
  );
}
