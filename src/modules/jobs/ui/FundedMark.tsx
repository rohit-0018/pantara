// Funded (Take-Rate §6): the poster paid the whole job in at posting and Pantara holds it, so the money is there before anyone starts.
// A mark workers can filter on; it never moves a job up the list.
export function FundedMark({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span title="The poster paid the whole job in; Pantara holds it until both sides confirm the work"
      className={`funded-mark justify-self-start inline-flex items-center gap-1.5 rounded-full font-bold ${size === "md" ? "h-8 px-3.5 text-[13px]" : "h-6 px-2.5 text-[11.5px]"}`}
      style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>
      <svg aria-hidden viewBox="0 0 16 16" width={size === "md" ? 14 : 12} height={size === "md" ? 14 : 12}><circle cx="8" cy="8" r="7" fill="var(--color-verified)" /><path d="M4.6 8.3 7 10.6l4.4-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      Funded
    </span>
  );
}
