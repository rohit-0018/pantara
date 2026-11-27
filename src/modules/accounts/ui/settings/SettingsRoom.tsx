// One room on Settings: a flat surface with its anchor and its heading (2026-11-27: no coloured bar on top and no mark beside the title;
// colour is kept for what carries meaning, a status or a field's own hue). The heading is in the body face, as everything on Settings is
// (client call 2026-11-26, 41:14: "these different fonts as well"), and a room says no line under it unless the line is a fact.

/** A room's surface, for a room drawn without SettingsRoom (a loading shape): flat, ruled, the same corners and padding. */
export const ROOM = "rounded-[22px] bg-surface border border-line p-5 md:p-6";
/** One list cut by hairlines: the rows sit on the line colour with a pixel between them, so each row is its own surface. */
export const LIST = "grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] min-w-0";
/** For an ActForm laid out as a grid: its button row (the form's last child) spans the grid under the fields, at the grid's own gap. */
export const FOOT = "[&>div:last-child]:col-span-full [&>div:last-child]:mt-0";

export function SettingsRoom({ id, title, sub, children, right }: { id: string; title: string; sub?: React.ReactNode; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section id={id} className={`${ROOM} grid gap-6 min-w-0 scroll-mt-20`}>
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="grid gap-1 min-w-0">
          <h2 className="text-[20px] md:text-[22px] font-[750] leading-[1.15] tracking-[-0.022em] text-ink">{title}</h2>
          {sub && <p className="text-[13.5px] text-ink-2">{sub}</p>}
        </div>
        {right && <div className="flex gap-2 items-center flex-wrap">{right}</div>}
      </div>
      {children}
    </section>
  );
}

/** A group inside a room: its name and one quiet line over what it holds. No fill and no frame of its own: the rows or the fields
 *  inside draw the shape, so a room reads as one surface with headed parts. */
export function Well({ label, sub, children, className, id }: { label?: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={`grid gap-3 min-w-0 content-start ${className ?? ""}`}>
      {(label || sub) && (
        <div className="grid gap-0.5 min-w-0">
          {label && <h3 className="text-[15px] font-[650] leading-snug text-ink">{label}</h3>}
          {sub && <p className="text-[13px] leading-[1.45] text-ink-2">{sub}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

/** Rows that are each their own control (revamp 2026-10-22, the prototype's ProfileEdit), as one list cut by hairlines: what it is and
 *  one line on what it does on the left, the control on the right; on a phone the control drops under. Any child is a row on the
 *  surface (`:where`, so a row's own ground, the ask tint, still wins). `tone="ask"` marks a row that waits on you. */
export function Rows({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <div role={label ? "group" : undefined} aria-label={label} className={`${LIST} [:where(&)>*]:bg-surface`}>
      {children}
    </div>
  );
}
export function Row({ title, sub, children, tone, stack }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; tone?: "ask"; /** the control under the words at every width */ stack?: boolean }) {
  return (
    <div className={`flex gap-x-6 gap-y-3 px-5 py-4 md:px-6 ${stack ? "flex-col" : "flex-wrap items-center justify-between"} ${tone === "ask" ? "bg-[color-mix(in_srgb,var(--color-brand-soft)_70%,var(--color-surface))]" : "bg-surface"}`}>
      <div className={`grid gap-0.5 min-w-0 ${stack ? "" : "flex-[1_1_260px]"}`}>
        <b className="text-[15px] font-[650]">{title}</b>
        {sub && <span className="text-[13.5px] text-ink-2">{sub}</span>}
      </div>
      {children !== undefined && <div className={`min-w-0 ${stack ? "" : "flex items-center gap-3 flex-wrap"}`}>{children}</div>}
    </div>
  );
}
