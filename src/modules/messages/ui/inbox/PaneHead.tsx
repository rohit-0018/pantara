// The right pane's head, as a messenger draws a chat's: on a phone the way back to the list first, then the face, the name over a quiet
// line, and the round controls at the far end (passed as children, so the server's acts stay where they are written).
import Link from "next/link";
import { cx } from "@/ui/proto";
import { BackIcon, iconBtn } from "./marks";

export function PaneHead({ title, sub, face, back = true, level = 2, children }: {
  title: React.ReactNode; /** the quiet line under the name */ sub?: React.ReactNode; face?: React.ReactNode;
  /** the way back to the list, for a phone that shows the pane alone; beside the list a wide screen needs none */ back?: boolean;
  /** 1 when the pane is the page (one conversation), 2 beside the list's h1 */ level?: 1 | 2; children?: React.ReactNode;
}) {
  const Title = level === 1 ? "h1" : "h2";
  return (
    <header className="flex items-center gap-3 shrink-0 min-w-0 min-h-[68px] px-3 md:px-5 py-3 border-b border-line-2">
      {back && <Link href="/inbox" aria-label="Back to the inbox" title="Back to the inbox" className={cx(iconBtn, "-ml-1 lg:hidden")}><BackIcon /></Link>}
      {face}
      <div className="grid gap-0.5 min-w-0 flex-1">
        <Title className="flex items-center gap-1.5 min-w-0 text-[17px] font-[750] leading-tight tracking-[-0.015em] text-ink">{title}</Title>
        {sub && <div className="flex items-center gap-1.5 min-w-0 text-[13px] text-ink-3">{sub}</div>}
      </div>
      {children}
    </header>
  );
}
