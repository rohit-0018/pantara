// Money's breakdown, folded: the net, the four states, when it moves, what is carried unpaid and the tiles behind each state. Every figure
// in it is already on the road above; the door says what waits and where each payment stands, and this is for reading the whole (2026-10-25).
import { Icon } from "@/ui/icons";
import "./money-depth.css";

export function Breakdown({ children }: { children: React.ReactNode }) {
  return (
    <details id="breakdown" className="group m-brk rounded-[28px] bg-surface scroll-mt-20">
      <summary className="flex items-center gap-4 cursor-pointer list-none px-5 md:px-6 py-4 min-h-16 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[14px] m-chip3d"><Icon name="chart" /></span>
        <span className="grid gap-0.5 flex-1 min-w-0"><b className="text-[15px] font-[650]">See the breakdown</b><span className="text-[13px] text-ink-2">Where it all stands, the four states and the jobs behind each, when it moves, and what you carry unpaid.</span></span>
        <span className="inline-flex items-center h-9 px-4 rounded-full border border-line m-chip3d text-[13px] font-semibold shrink-0"><span className="group-open:hidden">Show</span><span className="hidden group-open:inline">Hide</span></span>
      </summary>
      <div className="grid gap-8 px-4 md:px-6 pb-6">{children}</div>
    </details>
  );
}
