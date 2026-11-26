// The Inbox's two panes in one flat frame, as a messenger lays them (the X layout): the list on the left, the open pane on the right, a
// hairline between, and on a wide screen the frame as tall as the window with each pane scrolling in itself. The shell's foot padding is
// for pages that scroll, so the frame takes it back (the negative margin) and the window holds the frame exactly, its composer in view.
// A phone shows one pane at a time: the list, or the pane alone (a conversation, a view), which then takes the window's height too.
import { cx } from "@/ui/proto";

export function Frame({ list, pane, phone }: { list: React.ReactNode; pane: React.ReactNode; /** what a phone shows: the list, the pane alone, or both stacked */ phone: "list" | "pane" | "both"; }) {
  const tall = phone === "pane"; // the thread's composer at the foot of the window on a phone too; a short view just fills it
  return (
    // the page walks in (design/11 motion): travel only. clip, not hidden: a menu may hang below its head, never sideways off the frame
    <div className={cx("arrive mt-2 grid min-w-0 rounded-[22px] bg-surface border border-line [overflow-x:clip]",
      "lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)] lg:h-[calc(100dvh-88px)] lg:min-h-[560px] lg:-mb-[72px]",
      tall && "max-md:h-[calc(100dvh-136px)] md:max-lg:h-[calc(100dvh-88px)] max-lg:min-h-[480px] max-md:-mb-10 md:max-lg:-mb-[72px]")}>
      <div className={cx("min-w-0 lg:min-h-0 lg:border-r lg:border-line", phone === "pane" && "max-lg:hidden")}>{list}</div>
      <div className={cx("min-w-0 min-h-0", phone === "list" && "max-lg:hidden", phone === "both" && "max-lg:border-t max-lg:border-line")}>{pane}</div>
    </div>
  );
}
