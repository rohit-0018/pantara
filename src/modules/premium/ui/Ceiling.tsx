// The caps you are against, drawn as a distance (legacy/src/components/Ceiling.tsx): what you run, your plan's cap as a rule, and the
// next plan's cap on the same axis, so the plan that lifts it is a length, not a claim. Over the cap is drawn as over, never clamped.
export function Ceiling({ rows, nextName }: { rows: { key: string; label: string; used: number; cap: number; next: number | null }[]; nextName: string | null }) {
  if (!rows.length) return null;
  return (
    <div className="rounded-[20px] bg-surface text-ink p-4 md:p-5 grid gap-4">
      <span className="text-[11.5px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--color-delivered-deep)" }}>You have reached a limit</span>
      {rows.map((r) => {
        const next = r.next !== null && Number.isFinite(r.next) ? r.next : null; // a plan with no limit is said, not drawn
        const span = Math.max(r.used, r.cap, next ?? 0) * 1.06 || 1;
        const pc = (v: number) => `${Math.min(100, (v / span) * 100).toFixed(2)}%`;
        const over = r.used > r.cap;
        return (
          <div key={r.key} className="grid gap-1.5">
            <span className="text-[13px] font-semibold">{r.label}</span>
            <span aria-hidden className="relative block h-2.5 rounded-full bg-sunk mb-4">
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: pc(r.used), background: over ? "var(--color-disputed)" : "var(--color-delivered)" }} />
              <span className="absolute -top-1 h-[18px] w-0.5 bg-ink" style={{ left: pc(r.cap) }} />
              <i className="absolute top-4 -translate-x-1/2 not-italic text-[11px] text-ink-2 whitespace-nowrap" style={{ left: pc(r.cap) }}>your cap</i>
              {next !== null && next > r.cap && <>
                <span className="absolute -top-1 h-[18px] w-0.5" style={{ left: pc(next), background: "var(--color-verified)" }} />
                <i className="absolute top-4 -translate-x-full not-italic text-[11px] font-semibold whitespace-nowrap" style={{ left: pc(next), color: "var(--color-verified-deep)" }}>{nextName}</i>
              </>}
            </span>
            <span className="text-[14px]"><b className="tabular-nums" style={{ color: over ? "var(--color-disputed-deep)" : undefined }}>{r.used.toLocaleString("en-GB")}</b> running, {r.cap.toLocaleString("en-GB")} allowed.{r.next !== null && r.next > r.cap && nextName ? (Number.isFinite(r.next) ? ` ${nextName} allows ${r.next.toLocaleString("en-GB")}.` : ` ${nextName} has no limit.`) : ""}</span>
          </div>
        );
      })}
    </div>
  );
}
