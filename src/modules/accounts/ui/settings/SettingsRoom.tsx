// One room on Settings: a section with its anchor, a numbered label, the heading and the one line that says what the room is for.
import { PRoom, Label, H } from "@/ui/proto";

export function SettingsRoom({ id, n, title, sub, children, tone = "paper", right }: { id: string; n: number; title: string; sub?: React.ReactNode; children: React.ReactNode; tone?: "paper" | "sunk"; right?: React.ReactNode }) {
  return (
    <PRoom id={id} tone={tone} className="grid gap-5 scroll-mt-20">
      <div className="grid gap-1.5">
        <Label>{String(n).padStart(2, "0")} · {id}</Label>
        <H sub={sub} right={right}>{title}</H>
      </div>
      {children}
    </PRoom>
  );
}

/** A group inside a room: a quiet label over a ruled well (a line, not a fill, so the sunk inputs inside still read). */
export function Well({ label, children, className }: { label?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[20px] border border-line p-4 md:p-5 grid gap-3 min-w-0 ${className ?? ""}`}>
      {label && <Label>{label}</Label>}
      {children}
    </div>
  );
}
