// One room on Settings: a section with its anchor, the heading and the one line that says what the room is for.
import { PRoom, H } from "@/ui/proto";

export function SettingsRoom({ id, title, sub, children, tone = "paper", right }: { id: string; n?: number; title: string; sub?: React.ReactNode; children: React.ReactNode; tone?: "paper" | "sunk"; right?: React.ReactNode }) {
  return (
    <PRoom id={id} tone={tone} className="grid gap-5 scroll-mt-20">
      <H sub={sub} right={right}>{title}</H>
      {children}
    </PRoom>
  );
}

/** A group inside a room: a quiet label over a ruled well (a line, not a fill, so the sunk inputs inside still read). */
export function Well({ label, children, className }: { label?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[20px] border border-line p-4 md:p-5 grid gap-3 min-w-0 ${className ?? ""}`}>
      {label && <div className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">{label}</div>}
      {children}
    </div>
  );
}

/** Rows that are each their own control (revamp 2026-10-22, the prototype's ProfileEdit): what it is and one line on what it does on the
 *  left, the control on the right; on a phone the control drops under. `tone="ask"` marks a row that waits on you. */
export function Rows({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <div role={label ? "group" : undefined} aria-label={label} className="grid rounded-[24px] border border-line overflow-hidden [&>*+*]:border-t [&>*+*]:border-line-2">
      {children}
    </div>
  );
}
export function Row({ title, sub, children, tone, stack }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; tone?: "ask"; /** the control under the words at every width */ stack?: boolean }) {
  return (
    <div className={`flex gap-x-6 gap-y-3 px-5 py-4 md:px-6 ${stack ? "flex-col" : "flex-wrap items-center justify-between"} ${tone === "ask" ? "bg-brand-soft/60" : ""}`}>
      <div className={`grid gap-0.5 min-w-0 ${stack ? "" : "flex-[1_1_260px]"}`}>
        <b className="text-[15px] font-[650]">{title}</b>
        {sub && <span className="text-[13.5px] text-ink-2">{sub}</span>}
      </div>
      {children !== undefined && <div className={`min-w-0 ${stack ? "" : "flex items-center gap-3 flex-wrap"}`}>{children}</div>}
    </div>
  );
}
